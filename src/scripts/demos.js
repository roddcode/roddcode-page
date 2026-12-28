// The demos sit below the first screen, so they wait until the page is quiet.
const quiet = window.requestIdleCallback ?? ((run) => setTimeout(run, 300));
quiet(
  () => {
    if (document.querySelector(".stage")) import("./appointment.js");
    import("./replicas.js");
  },
  { timeout: 1500 },
);
