import { useState } from "react";
import UrlForm from "./components/UrlForm";
import UrlList from "./components/UrlList";
import "./App.css";

function App() {
  const [refresh, setRefresh] = useState(false);

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <span className="logo-text">LinkSnap</span>
        </div>
        <p className="tagline">Shorten. Share. Track.</p>
      </header>
      <main className="main">
        <UrlForm onUrlCreated={() => setRefresh(!refresh)} />
        <UrlList refresh={refresh} />
      </main>
    </div>
  );
}

export default App;