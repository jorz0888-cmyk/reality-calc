import { useState, useRef, useEffect, useCallback } from "react";

const STORAGE_KEY = "reality-calc-data";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { customers: [] };
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Save failed:", e);
  }
}

function formatNum(n) {
  const abs = Math.abs(n);
  const formatted =
    abs % 1 === 0 ? abs.toFixed(0) : abs.toFixed(2).replace(/0+$/, "");
  return n >= 0 ? `+${formatted}` : `-${formatted}`;
}

function calcReal(val) {
  if (val === 0) return 0;
  return val > 0 ? val * 0.92 : val * 0.98;
}

function calcNoReturn(val) {
  if (val === 0) return 0;
  return val > 0 ? val * 0.90 : val;
}

function getStats(entries) {
  const totalReal = entries.reduce((s, e) => s + e.real, 0);
  const totalNoReturn = entries.reduce((s, e) => s + calcNoReturn(e.original), 0);
  return { totalReal, totalNoReturn };
}

export default function App() {
  const [customers, setCustomers] = useState(() => loadData().customers);
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("list");
  const [input, setInput] = useState("");
  const [sign, setSign] = useState("+");
  const [newName, setNewName] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    saveData({ customers });
  }, [customers]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [customers, selectedId]);

  const selected = customers.find((c) => c.id === selectedId);

  const addCustomer = () => {
    const name = newName.trim();
    if (!name) return;
    const id = Date.now().toString();
    setCustomers((prev) => [
      ...prev,
      { id, name, entries: [], createdAt: new Date().toISOString() },
    ]);
    setNewName("");
    setSelectedId(id);
    setView("detail");
  };

  const deleteCustomer = (id) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setConfirmDelete(null);
    if (selectedId === id) {
      setSelectedId(null);
      setView("list");
    }
  };

  const addEntry = () => {
    const raw = parseFloat(input);
    if (isNaN(raw) || raw === 0 || !selectedId) return;
    const signed = sign === "+" ? Math.abs(raw) : -Math.abs(raw);
    const real = calcReal(signed);
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === selectedId
          ? {
              ...c,
              entries: [
                ...c.entries,
                { original: signed, real, date: new Date().toISOString() },
              ],
            }
          : c
      )
    );
    setInput("");
  };

  const removeEntry = (idx) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === selectedId
          ? { ...c, entries: c.entries.filter((_, i) => i !== idx) }
          : c
      )
    );
  };

  const clearEntries = () => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, entries: [] } : c))
    );
    setConfirmClear(false);
  };

  // ── Customer List ──
  if (view === "list") {
    return (
      <div style={s.wrapper}>
        <div style={s.bgGrid} />
        <div style={s.header}>
          <div style={s.titleRow}>
            <div>
              <h1 style={s.title}>B収支計算機</h1>
              <p style={s.subtitle}>BALANCE CALCULATOR</p>
            </div>
            <button style={s.infoBtn} onClick={() => setShowInfo(!showInfo)}>
              ?
            </button>
          </div>
          {showInfo && (
            <div style={s.infoBox}>
              <p style={s.infoText}>
                <span style={{ color: "#2dd4a0", fontWeight: 700 }}>2部有り</span>
                ：収入×0.92 / 損失×0.98
              </p>
              <p style={s.infoText}>
                <span style={{ color: "#e8a838", fontWeight: 700 }}>2部無し</span>
                ：収入×0.90 / 損失そのまま
              </p>
              <p
                style={{
                  ...s.infoText,
                  opacity: 0.5,
                  marginTop: 8,
                  fontSize: 11,
                }}
              >
                データはこのスマホ内にのみ保存されます
              </p>
            </div>
          )}
        </div>

        <div style={s.customerList}>
          {customers.length === 0 && (
            <div style={s.empty}>
              <span style={{ fontSize: 36, marginBottom: 10 }}>👤</span>
              <p style={s.emptyText}>顧客を追加してください</p>
            </div>
          )}
          {customers.map((c) => {
            const stats = getStats(c.entries);
            const isDeleting = confirmDelete === c.id;
            return (
              <div
                key={c.id}
                style={s.customerCard}
                onClick={() => {
                  if (!isDeleting) {
                    setSelectedId(c.id);
                    setView("detail");
                  }
                }}
              >
                <div style={s.customerCardTop}>
                  <div style={s.customerAvatar}>{c.name[0]}</div>
                  <div style={{ flex: 1 }}>
                    <div style={s.customerName}>{c.name}</div>
                    <div style={s.customerMeta}>
                      {c.entries.length}件の取引
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={s.statLabel}>2部有り合計</div>
                    <div
                      style={{
                        fontSize: 18,
                        fontWeight: 800,
                        color: stats.totalReal >= 0 ? "#2dd4a0" : "#f0605d",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatNum(stats.totalReal)}
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    marginTop: 8,
                    gap: 8,
                  }}
                >
                  {isDeleting ? (
                    <>
                      <span style={{ fontSize: 12, color: "rgba(232,230,225,0.6)" }}>
                        本当に削除しますか？
                      </span>
                      <button
                        style={s.confirmYes}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomer(c.id);
                        }}
                      >
                        はい
                      </button>
                      <button
                        style={s.confirmNo}
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete(null);
                        }}
                      >
                        いいえ
                      </button>
                    </>
                  ) : (
                    <button
                      style={s.deleteBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDelete(c.id);
                      }}
                    >
                      削除
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={s.inputArea}>
          <div style={s.inputRow}>
            <input
              type="text"
              placeholder="新しい顧客名"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCustomer()}
              style={{ ...s.input, fontSize: 15 }}
            />
            <button style={s.addBtn} onClick={addCustomer}>
              追加
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Detail View ──
  const entries = selected?.entries || [];
  const stats = getStats(entries);

  return (
    <div style={s.wrapper}>
      <div style={s.bgGrid} />

      <div style={s.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            style={s.backBtn}
            onClick={() => {
              setView("list");
              setSelectedId(null);
              setConfirmClear(false);
            }}
          >
            ←
          </button>
          <div>
            <h1 style={{ ...s.title, fontSize: 22 }}>{selected?.name}</h1>
            <p style={s.subtitle}>{entries.length}件の取引</p>
          </div>
        </div>
      </div>

      <div style={s.entryList} ref={listRef}>
        {entries.length === 0 && (
          <div style={s.empty}>
            <span style={{ fontSize: 28, marginBottom: 8 }}>↓</span>
            <p style={s.emptyText}>金額を入力してください</p>
          </div>
        )}
        {entries.map((e, i) => {
          const isPos = e.original >= 0;
          return (
            <div
              key={i}
              style={{
                ...s.row,
                borderLeft: `3px solid ${isPos ? "#2dd4a0" : "#f0605d"}`,
              }}
            >
              <div style={s.rowLeft}>
                <span
                  style={{
                    ...s.rowOriginal,
                    color: isPos ? "#2dd4a0" : "#f0605d",
                  }}
                >
                  {formatNum(e.original)}
                </span>
                <span style={s.arrow}>→</span>
                <span style={s.rowReal}>{formatNum(e.real)}</span>
              </div>
              <button style={s.removeBtn} onClick={() => removeEntry(i)}>
                ×
              </button>
            </div>
          );
        })}
      </div>

      {entries.length > 0 && (
        <div style={s.totals}>
          <div style={s.totalRow}>
            <span style={s.totalLabel}>2部有り合計</span>
            <span
              style={{
                ...s.totalValBig,
                color: stats.totalReal >= 0 ? "#2dd4a0" : "#f0605d",
              }}
            >
              {formatNum(stats.totalReal)}
            </span>
          </div>
          <div style={s.diffRow}>
            <span style={s.totalLabel}>2部無し合計</span>
            <span
              style={{
                ...s.totalValBig,
                color: stats.totalNoReturn >= 0 ? "#e8a838" : "#f0605d",
              }}
            >
              {formatNum(stats.totalNoReturn)}
            </span>
          </div>
        </div>
      )}

      <div style={s.inputArea}>
        <div style={s.inputRow}>
          <button
            style={{
              ...s.signBtn,
              background: sign === "+" ? "#2dd4a0" : "#f0605d",
              color: "#0a0e17",
            }}
            onClick={() => setSign((p) => (p === "+" ? "-" : "+"))}
          >
            {sign}
          </button>
          <input
            type="number"
            min="0"
            step="any"
            placeholder="金額"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addEntry()}
            style={s.input}
          />
          <button style={s.addBtn} onClick={addEntry}>
            追加
          </button>
        </div>
        {entries.length > 0 && (
          <>
            {confirmClear ? (
              <div style={s.confirmClearRow}>
                <span style={{ fontSize: 12, color: "rgba(232,230,225,0.6)" }}>
                  全ての取引を削除しますか？
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button style={s.confirmYes} onClick={clearEntries}>
                    はい
                  </button>
                  <button
                    style={s.confirmNo}
                    onClick={() => setConfirmClear(false)}
                  >
                    いいえ
                  </button>
                </div>
              </div>
            ) : (
              <button
                style={s.clearBtn}
                onClick={() => setConfirmClear(true)}
              >
                取引をクリア
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const s = {
  wrapper: {
    position: "relative",
    width: "100%",
    maxWidth: 420,
    margin: "0 auto",
    minHeight: "100dvh",
    background: "#0a0e17",
    fontFamily: "'Noto Sans JP', 'Helvetica Neue', sans-serif",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    color: "#e8e6e1",
  },
  bgGrid: {
    position: "absolute",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(45,212,160,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(45,212,160,0.03) 1px, transparent 1px)",
    backgroundSize: "24px 24px",
    pointerEvents: "none",
    zIndex: 0,
  },
  header: {
    position: "relative",
    zIndex: 1,
    padding: "max(env(safe-area-inset-top), 20px) 20px 14px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  titleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: 900,
    letterSpacing: 4,
    color: "#e8e6e1",
    lineHeight: 1.2,
  },
  subtitle: {
    margin: "2px 0 0",
    fontSize: 10,
    letterSpacing: 3,
    color: "rgba(232,230,225,0.35)",
    fontWeight: 500,
  },
  infoBtn: {
    width: 30,
    height: 30,
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.15)",
    background: "transparent",
    color: "rgba(255,255,255,0.5)",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  infoBox: {
    marginTop: 12,
    padding: "10px 12px",
    borderRadius: 8,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.06)",
  },
  infoText: {
    margin: "3px 0",
    fontSize: 12,
    lineHeight: 1.6,
    color: "rgba(232,230,225,0.75)",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "transparent",
    color: "#e8e6e1",
    fontSize: 18,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  customerList: {
    position: "relative",
    zIndex: 1,
    flex: 1,
    overflowY: "auto",
    padding: "12px 20px",
    WebkitOverflowScrolling: "touch",
  },
  customerCard: {
    padding: "14px",
    marginBottom: 8,
    borderRadius: 10,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.06)",
    cursor: "pointer",
  },
  customerCardTop: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  customerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 10,
    background: "linear-gradient(135deg, #2dd4a0 0%, #1a8a6a 100%)",
    color: "#0a0e17",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18,
    fontWeight: 900,
    flexShrink: 0,
  },
  customerName: { fontSize: 16, fontWeight: 700, marginBottom: 1 },
  customerMeta: { fontSize: 11, color: "rgba(232,230,225,0.35)" },
  statLabel: { fontSize: 10, color: "rgba(232,230,225,0.35)", marginBottom: 2 },
  deleteBtn: {
    padding: "5px 12px",
    borderRadius: 5,
    border: "1px solid rgba(240,96,93,0.2)",
    background: "transparent",
    color: "rgba(240,96,93,0.5)",
    fontSize: 11,
    cursor: "pointer",
  },
  confirmYes: {
    padding: "5px 14px",
    borderRadius: 5,
    border: "1px solid rgba(240,96,93,0.5)",
    background: "rgba(240,96,93,0.15)",
    color: "#f0605d",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  confirmNo: {
    padding: "5px 14px",
    borderRadius: 5,
    border: "1px solid rgba(255,255,255,0.15)",
    background: "transparent",
    color: "rgba(232,230,225,0.6)",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  entryList: {
    position: "relative",
    zIndex: 1,
    flex: 1,
    overflowY: "auto",
    padding: "12px 20px",
    WebkitOverflowScrolling: "touch",
  },
  empty: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: 120,
    opacity: 0.3,
  },
  emptyText: { fontSize: 13, margin: 0 },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 12px",
    marginBottom: 5,
    borderRadius: 6,
    background: "rgba(255,255,255,0.03)",
  },
  rowLeft: { display: "flex", alignItems: "center", gap: 10 },
  rowOriginal: {
    fontSize: 15,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
    minWidth: 65,
    textAlign: "right",
  },
  arrow: { color: "rgba(255,255,255,0.2)", fontSize: 12 },
  rowReal: {
    fontSize: 15,
    fontWeight: 500,
    color: "rgba(232,230,225,0.85)",
    fontVariantNumeric: "tabular-nums",
  },
  removeBtn: {
    background: "none",
    border: "none",
    color: "rgba(255,255,255,0.2)",
    fontSize: 16,
    cursor: "pointer",
    padding: "4px 8px",
  },
  totals: {
    position: "relative",
    zIndex: 1,
    padding: "14px 20px",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(255,255,255,0.02)",
  },
  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  totalLabel: {
    fontSize: 12,
    color: "rgba(232,230,225,0.55)",
    letterSpacing: 1,
    fontWeight: 600,
  },
  totalValBig: {
    fontSize: 20,
    fontWeight: 900,
    fontVariantNumeric: "tabular-nums",
  },
  diffRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 8,
    borderTop: "1px dashed rgba(255,255,255,0.08)",
  },
  inputArea: {
    position: "relative",
    zIndex: 1,
    padding: "14px 20px max(env(safe-area-inset-bottom), 20px)",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(0,0,0,0.3)",
  },
  inputRow: { display: "flex", gap: 8, alignItems: "stretch" },
  signBtn: {
    width: 48,
    height: 48,
    borderRadius: 8,
    border: "none",
    fontSize: 24,
    fontWeight: 900,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.05)",
    color: "#e8e6e1",
    fontSize: 17,
    fontWeight: 600,
    padding: "0 14px",
    outline: "none",
    fontVariantNumeric: "tabular-nums",
    WebkitAppearance: "none",
  },
  addBtn: {
    height: 48,
    padding: "0 20px",
    borderRadius: 8,
    border: "none",
    background: "rgba(255,255,255,0.1)",
    color: "#e8e6e1",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    letterSpacing: 2,
    flexShrink: 0,
  },
  clearBtn: {
    marginTop: 8,
    width: "100%",
    padding: "9px 0",
    borderRadius: 6,
    border: "1px solid rgba(240,96,93,0.3)",
    background: "transparent",
    color: "#f0605d",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    letterSpacing: 1,
  },
  confirmClearRow: {
    marginTop: 8,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid rgba(240,96,93,0.2)",
    background: "rgba(240,96,93,0.05)",
  },
};
