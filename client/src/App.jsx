import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import { S, C, applyAccent } from "./theme.js";
import { initAudio, setSoundEnabled } from "./sounds.js";
import UserSelect from "./components/UserSelect.jsx";
import WorkoutDay from "./components/WorkoutDay.jsx";
import Stats from "./components/Stats.jsx";
import RoutineEditor from "./components/RoutineEditor.jsx";
import Nav from "./components/Nav.jsx";

const LAST_USER_KEY = "gym-log:last-user";
const readLast = () => {
  try {
    return Number(localStorage.getItem(LAST_USER_KEY)) || null;
  } catch {
    return null;
  }
};

export default function App() {
  const [library, setLibrary] = useState([]);
  const [user, setUser] = useState(null);
  const [routine, setRoutine] = useState(null);
  const [screen, setScreen] = useState("select");
  const [error, setError] = useState(null);
  const [lastUserId, setLastUserId] = useState(readLast);
  const [routineKey, setRoutineKey] = useState(0);

  const loadLibrary = useCallback(async () => {
    try {
      setLibrary(await api.get("/api/exercises"));
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const libById = useMemo(() => Object.fromEntries(library.map((e) => [e.id, e])), [library]);

  // The whole app takes the accent of whoever is logged in; default accent on the start screen.
  useEffect(() => {
    applyAccent(user?.color);
  }, [user?.color]);

  const openUser = async (u) => {
    initAudio(); // inside the tap gesture so iOS lets us play sounds later
    setSoundEnabled(u.settings.sound);
    try {
      const r = await api.get(`/api/users/${u.id}/routine`);
      setUser(u);
      setRoutine(r);
      setScreen("workout");
      setLastUserId(u.id);
      try {
        localStorage.setItem(LAST_USER_KEY, String(u.id));
      } catch {
        /* ignore */
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const refreshUser = async () => {
    if (!user) return;
    const [u, r] = await Promise.all([api.get(`/api/users/${user.id}`), api.get(`/api/users/${user.id}/routine`)]);
    setUser(u);
    setRoutine(r);
    setSoundEnabled(u.settings.sound);
    setRoutineKey((k) => k + 1);
  };

  const back = () => {
    setUser(null);
    setRoutine(null);
    setScreen("select");
  };

  const toggleSound = async () => {
    const next = !user.settings.sound;
    setSoundEnabled(next);
    setUser({ ...user, settings: { ...user.settings, sound: next } });
    try {
      await api.patch(`/api/users/${user.id}`, { settings: { sound: next } });
    } catch {
      /* keep local state */
    }
  };

  if (error && !user) {
    return (
      <div style={S.app}>
        <div style={{ ...S.card, marginTop: 40, color: C.red }}>
          {error}
          <div style={{ marginTop: 10 }}>
            <button style={S.btn} onClick={() => { setError(null); loadLibrary(); }}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !routine) return <UserSelect onOpen={openUser} lastUserId={lastUserId} />;

  return (
    <>
      {screen === "workout" && (
        <WorkoutDay
          key={`${user.id}-${routineKey}`}
          user={user}
          routine={routine}
          libById={libById}
          onBack={back}
          soundOn={user.settings.sound}
          onToggleSound={toggleSound}
          onUserChange={refreshUser}
        />
      )}
      {screen === "stats" && <Stats key={user.id} user={user} routine={routine} libById={libById} />}
      {screen === "routine" && (
        <RoutineEditor
          key={`${user.id}-${routineKey}`}
          user={user}
          routine={routine}
          library={library}
          libById={libById}
          onLibraryChange={loadLibrary}
          onSaved={async () => {
            await refreshUser();
            setScreen("workout");
          }}
          onDeleted={() => {
            try {
              localStorage.removeItem(LAST_USER_KEY);
            } catch {
              /* ignore */
            }
            setLastUserId(null);
            back();
          }}
        />
      )}
      <Nav screen={screen} onChange={setScreen} />
    </>
  );
}
