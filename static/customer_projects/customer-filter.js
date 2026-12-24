// Only inspect records already rendered for this viewer.
(() => {
  const filter = document.querySelector('[data-customer-filter]');
  if (!filter) return;
  const input = filter.querySelector('input');
  const status = filter.querySelector('[role="status"]');
  const entries = Array.from(document.querySelectorAll('#cp-customers > article'), row => ({
    row,
    text: Array.from(row.querySelectorAll('.cp-customer-link strong, small'), node => node.textContent)
      .join(' ').toLocaleLowerCase()
  }));
  filter.hidden = false;
  input.addEventListener('input', () => {
    const query = input.value.trim().toLocaleLowerCase();
    let matches = 0;
    for (const {row, text} of entries) {
      row.hidden = !text.includes(query);
      if (!row.hidden) matches++;
    }
    status.textContent = query ? (matches ? '找到 ' + matches + ' 个客户' : '未找到客户，请更换关键词。') : '';
  });
})();
