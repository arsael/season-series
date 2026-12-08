const frames = (await (await fetch("demo.cast")).text())
  .trim()
  .split("\n")
  .slice(1)
  .map(JSON.parse);
let timers = [];
document.getElementById("play").onclick = () => {
  timers.forEach(clearTimeout);
  const screen = document.getElementById("screen");
  screen.textContent = "";
  timers = frames.map(([t, , text]) =>
    setTimeout(() => {
      screen.textContent += text;
    }, t * 1000),
  );
};
