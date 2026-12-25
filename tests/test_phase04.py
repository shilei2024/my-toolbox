"""Phase 04 contracts. Import with an isolated app environment."""
import io
import re
import unittest
import zipfile
from unittest.mock import patch

from PIL import Image
from app import create_app
from tests.test_workspace_ui import WorkspaceConfig


class WorkspaceTests04(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch('app.get_config', return_value=WorkspaceConfig):
            cls.app = create_app()

    def setUp(self):
        self.c = self.app.test_client()
        page = self.c.get('/tools/image-convert').text
        self.headers = {'Accept': 'application/json', 'X-CSRFToken': re.search('name="csrf-token" content="([^"]+)"', page)[1]}

    def post(self, tool, **data):
        return self.c.post('/tools/'+tool+'/process', data=data, headers=self.headers)

    def test_image(self):
        raw = io.BytesIO()
        im = Image.new('RGBA', (40, 80), (0, 0, 0, 0))
        exif = im.getexif()
        exif[274] = 6
        im.save(raw, 'PNG', exif=exif)
        raw.seek(0)
        first = self.post('image-compress', image=(raw, 'x.png')).json
        self.assertEqual((first['width'], first['height']), (80, 40))
        self.assertEqual(self.app.test_client().get(first['url']).status_code, 404)
        with self.c.get(first['url']) as r:
            self.assertEqual(Image.open(io.BytesIO(r.data)).getpixel((0, 0))[3], 0)
        second = self.post('image-convert', source=first['filename'], format='jpg', rotate=90, crop='0,0,20,30').json
        with self.c.get(second['url']) as r:
            out = Image.open(io.BytesIO(r.data))
            self.assertEqual(out.size, (20, 30))
            self.assertEqual(out.getpixel((0, 0)), (255, 255, 255))
        with self.c.post('/tools/image-convert/export', headers=self.headers,
                         data=dict(source=[first['filename'],second['filename']])) as r:
            self.assertEqual(len(zipfile.ZipFile(io.BytesIO(r.data)).namelist()), 2)
        with patch.dict(self.app.config, ANON_FREE_LIMIT=1):
            self.assertEqual(self.post('image-convert', source=first['filename'], format='gif').status_code, 429)

    def test_gif(self):
        raw = io.BytesIO()
        Image.new('RGB',(20,20),'red').save(raw,'GIF',save_all=True,append_images=[Image.new('RGB',(20,20),'blue')])
        raw.seek(0)
        self.assertEqual(self.post('image-compress', image=(raw,'x.gif')).status_code, 400)

    def test_text(self):
        self.assertEqual(self.post('text-dedup', text=' A \na\nB', trim='1', ignore_case='1').json['result'], 'A\nB')
        self.assertEqual(self.post('color-convert', color='rgb(999,0,0)').status_code, 400)
        r = self.post('unit-convert', value='1', category='storage', from_unit='B', to_unit='PB')
        self.assertGreater(r.json['result'], 0)
        with patch.dict(self.app.config, ANON_FREE_LIMIT=1):
            self.assertEqual(self.post('text-dedup', text='a').status_code, 429)
        data = {'from':'json', 'to':'csv', 'text':'[{"a":1},{"b":"=2+2"}]'}
        self.assertIn('a,b', self.post('data-convert', **data).json['result'])
        data['to'] = 'xlsx'
        out = self.post('data-convert', **data).json
        from openpyxl import load_workbook
        with self.c.get(out['url']) as res:
            cell = load_workbook(io.BytesIO(res.data)).active['B3']
            self.assertEqual((cell.value,cell.data_type), ('=2+2','s'))

    def test_developer(self):
        moment = self.post('timestamp', direction='dt2ts', value='2026-01-01T08:00:00.789').json['result']
        self.assertEqual(moment['china'], '2026-01-01 08:00:00 UTC+08:00')
        self.assertEqual(moment['utc'], '2026-01-01 00:00:00 UTC')
        self.assertEqual(self.post('timestamp', value='1e1000000').status_code, 400)
        self.assertEqual(moment['milliseconds'], 1767225600789)
        self.assertEqual(self.post('timestamp', value='-1', unit='us').json['result']['microseconds'], '-1')
        self.assertEqual(self.post('base64', text='!!!', action='decode').status_code, 400)
        self.assertEqual(self.post('base64', text='YQ==\n', action='decode').json['result'], 'a')
        self.assertEqual(self.post('url-codec', text=' A+ ').json['result'], '%20A%2B%20')
        out = self.post('regex-tester', pattern='a', text='a'*230).json
        self.assertEqual((out['count'], len(out['matches'])), (230, 200))
        self.assertEqual(self.post('sql-formatter', sql='SELECT 1; SELECT 2;').json['statements'], 2)
        self.assertEqual(self.post('json-formatter', text='[NaN]').status_code, 400)
        self.assertEqual(self.post('json-formatter', text='[]').status_code, 200)
        with patch.dict(self.app.config, ANON_FREE_LIMIT=1):
            self.assertEqual(self.post('json-formatter', text='[]').status_code, 429)

    def test_business(self):
        from openpyxl import Workbook, load_workbook
        with patch.dict(self.app.config, ENFORCE_PRIVATE_TOOL_ACCESS_IN_TESTS=True):
            self.assertEqual(self.post('fcst-merge').status_code, 403)
            self.assertEqual(self.c.get('/tools/reimbursement/api/invoices').status_code, 403)
        wb = Workbook()
        sheet = wb.active
        sheet['J1'] = '2026-03'
        for row in (2, 3, 6):
            sheet[f'E{row}'] = '=PN'
            sheet[f'E{row}'].data_type = 's'
            sheet[f'J{row}'] = row
        raw = io.BytesIO()
        wb.save(raw)
        def upload():
            return (io.BytesIO(raw.getvalue()), 'sample.xlsx')

        def corrupt(_, totals):
            totals['=PN']['三月'] = 900
            raise ValueError('private')
        with patch('tools.fcst_merge._read_xls_fcst', side_effect=corrupt):
            response = self.post('fcst-merge', files=[(io.BytesIO(b'x'), 'x.xls'), upload(), upload()])
        self.assertNotIn('private', response.text)
        self.assertEqual(response.json['stats']['files_read'], 2)
        with self.c.get(response.json['url']) as file:
            result = load_workbook(io.BytesIO(file.data))
            self.assertEqual(result.active['A2'].data_type, 's')
            self.assertEqual(result.active['D2'].value, 16)
            self.assertEqual(result.worksheets[1]['C2'].value, 16)
        with patch('tools.fcst_merge._stage_to_uploads', side_effect=OSError), patch('tools.fcst_merge.commit_usage') as usage:
            self.assertEqual(self.post('fcst-merge', files=upload()).status_code, 500)
            usage.assert_not_called()

    def test_registry_search(self):
        self.assertTrue(self.app.config["TOOL_SEARCH"])
        self.assertTrue(all(t['terms'] for t in self.app.config["TOOL_SEARCH"].values()))
        html = self.c.get('/').text
        for word in ('rotate pdf', '图片裁剪', 'textdiff', 'zip-extractor', 'decodeBtn'):
            self.assertIn(word, html)
        for word in ('forecast merge', 'expense claims', '料号映射'):
            self.assertNotIn(word, html)
        self.assertEqual(self.c.get('/tools/pdf-rotate').status_code, 200)
