import { useEffect, useState } from "react";
import { LINES, openStudio } from "./content";
import { holdScroll, reduced, startPage } from "./lib/frame";
import { Dock } from "./scenes/Dock";
import { Field } from "./scenes/Field";
import { Footer } from "./scenes/Footer";
import { Loader } from "./scenes/Loader";
import { Opening } from "./scenes/Opening";
import { Still } from "./scenes/Still";

export default function App() {
  const [still, setStill] = useState(reduced);
  const [ready, setReady] = useState(false);
  const [pick, setPick] = useState(0);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setStill(query.matches);
      setReady(false); // the loader plays again when motion comes back
    };
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    const stop = startPage(!still);
    return stop;
  }, [still]);

  useEffect(() => {
    if (!still) holdScroll(!ready);
  }, [ready, still]);

  if (still) return <Still />;
  const next = () => setPick((n) => (n + 1) % LINES.length);
  return (
    <div className={ready ? "is-ready" : ""}>
      <Loader onOpen={() => setReady(true)} />
      <main>
        <Opening ready={ready} pick={pick} onNext={next} />
        <Field onStart={openStudio} />
      </main>
      <Footer />
      <Dock onStart={openStudio} />
    </div>
  );
}
