// The shared list already submits the PDFs in their visible order.
(() => {
  const input = document.getElementById('pdfs');
  input.addEventListener('filesupdated', () => {
    document.getElementById('orderInput').value = Array.from(input.files, (_, index) => index).join(',');
    document.getElementById('submitBtn').disabled = input.files.length < 2;
  });
})();
