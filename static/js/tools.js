// Client-side page-range validation for the PDF split tool.
(function () {
  // ----- PDF split: validate range pattern on input -----
  const ranges = document.getElementById("ranges");
  const submit = document.getElementById("submitBtn");
  if (ranges && submit && ranges.form.id === "splitForm") {
    const re = /^\s*\d+(\s*-\s*\d+)?(\s*,\s*\d+(\s*-\s*\d+)?)*\s*$/;
    function check() {
      const ok = ranges.value.split(";").every(part => re.test(part));
      submit.disabled = !ok;
      document.getElementById("rangesHelp").classList.toggle("text-danger", !!ranges.value && !ok);
    }
    ranges.addEventListener("input", check);
    check();
  }
})();
