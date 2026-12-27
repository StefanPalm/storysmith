// The explanation belongs to the recording. Comparing never mutates the draft.
function addStoryWhy(movie, transcript) {
  const note = project.why;
  if (!note) return;
  const panel = document.createElement("details");
  panel.className = "storyWhy";
  panel.hidden = true;
  panel.innerHTML = `
    <summary>Why this story?</summary>
    <div class="whyBody">
      <div><img alt=""><small>Still from the original recording</small></div>
      <div><h3></h3>
        <div aria-live="polite"><small></small><blockquote></blockquote><p></p></div>
        <button type="button"></button>
      </div>
    </div>
    <p class="whyLimit"></p>`;
  const find = (selector) => panel.querySelector(selector);
  find("h3").textContent = note.question;
  find(".whyLimit").textContent = note.limit;
  const button = find("button");
  let alternate = false;
  function show(other) {
    alternate = other;
    const choice = other ? note.alternative : note.original;
    const beat = beats.find((b) => b.id === choice.beat);
    find("img").src = "data:image/jpeg;base64," + whyFrames[Number(other)];
    find("img").alt = beat.visual;
    find("[aria-live] small").textContent = other
      ? "Alternative wording"
      : "Recorded wording";
    find("blockquote").textContent =
      "“" + (other ? choice.line : beat.spoken) + "”";
    find("p").textContent = choice.reason;
    button.textContent = other
      ? "Back to the original"
      : "Compare another approach";
  }
  button.onclick = () => show(!alternate);
  panel.ontoggle = () => {
    if (!panel.open) return show(false);
    movie.pause();
    panel.scrollIntoView({ block: "nearest" });
  };
  const reading = transcript.closest("details");
  reading.before(panel);
  const reveal = () => {
    if (!panel.hidden) return;
    show(false);
    panel.hidden = false;
  };
  movie.addEventListener("ended", reveal);
  reading.addEventListener("toggle", () => {
    if (reading.open) reveal();
  });
}
addStoryWhy(v, $("transcript"));
