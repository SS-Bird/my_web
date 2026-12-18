/* Academic sketchbook: shared behaviour for every entry.
   Every page gets a back button, top left, unless it already has one
   (an element with class "back"). Entries live one folder down, so "../"
   is always the sketchbook index; from the index, "../" is the main site.
   A new entry only needs:  <script src="../sketchbook.js" defer></script>  */
(() => {
  if (document.querySelector(".back")) return;
  const isIndex = !!document.querySelector("main.sketchbook");
  const a = document.createElement("a");
  a.className = "back";
  a.href = "../";
  a.textContent = isIndex ? "← main site" : "← sketchbook";
  document.body.prepend(a);
})();
