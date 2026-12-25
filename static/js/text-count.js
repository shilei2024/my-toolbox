self.onmessage = ({data})=>{
  let lines=1, chars=0;
  for(const ch of data){chars++;if(ch==='\n')lines++;}
  self.postMessage(chars+' 字符 · '+lines+' 行');
};
