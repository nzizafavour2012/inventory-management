import { useEffect, useMemo, useState } from "react";
import axios from "axios";

axios.defaults.withCredentials = true;
axios.defaults.baseURL = "";

const tabs = [
  { id: "purchased", title: "Purchased Parts" },
  { id: "stock-in", title: "Stock In" },
  { id: "stock-out", title: "Stock Out" },
  { id: "reports", title: "Reports" },
];

const fieldClass = "w-full rounded border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none";
const buttonClass = "rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700";

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("purchased");
  const [message, setMessage] = useState("");
  const [loginData, setLoginData] = useState({ userName: "", password: "" });
  const [registerData, setRegisterData] = useState({ userName: "", password: "" });
  const [authMode, setAuthMode] = useState("login");

  const [purchaseForm, setPurchaseForm] = useState({ P_Name: "", quantity: 1, unit_price: 0 });
  const [purchases, setPurchases] = useState([]);
  const [stockInForm, setStockInForm] = useState({ P_id: "", date: "", quantity: 1 });
  const [stockIns, setStockIns] = useState([]);
  const [stockOutForm, setStockOutForm] = useState({ P_id: "", date: "", quantity: 1 });
  const [stockOuts, setStockOuts] = useState([]);
  const [reports, setReports] = useState({ daily: null, monthly: null });

  const loadSession = async () => {
    try {
      const res = await axios.get("/api/session");
      setAuthenticated(res.data.authenticated);
      if (res.data.authenticated) {
        setUserName(res.data.userName);
        await loadData();
      }
    } catch (error) {
      setMessage("Unable to verify session.");
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    await Promise.all([loadPurchases(), loadStockIns(), loadStockOuts(), loadReports()]);
  };

  const loadPurchases = async () => {
    const res = await axios.get("/api/purchased");
    setPurchases(res.data);
  };

  const loadStockIns = async () => {
    const res = await axios.get("/api/stock-in");
    setStockIns(res.data);
  };

  const loadStockOuts = async () => {
    const res = await axios.get("/api/stock-out");
    setStockOuts(res.data);
  };

  const loadReports = async () => {
    const daily = await axios.get("/api/reports/daily");
    const monthly = await axios.get("/api/reports/monthly");
    setReports({ daily: daily.data, monthly: monthly.data });
  };

  useEffect(() => {
    loadSession();
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      const res = await axios.post("/api/login", loginData);
      setMessage(res.data.message);
      setAuthenticated(true);
      setUserName(loginData.userName);
      await loadData();
    } catch (error) {
      setMessage(error.response?.data?.message || "Login failed.");
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    try {
      const res = await axios.post("/api/register", {
        userName: registerData.userName,
        password: registerData.password,
      });
      setMessage(res.data.message + " You can now log in.");
      setAuthMode("login");
      setRegisterData({ userName: "", password: "" });
    } catch (error) {
      console.error("Register error", error);
      const serverMessage = error.response?.data?.message;
      const status = error.response?.status;
      const fallback = error.message || "Registration failed.";
      setMessage(serverMessage ? `${serverMessage}` : `Registration failed. ${fallback}${status ? ` (${status})` : ""}`);
    }
  };

  const handleLogout = async () => {
    await axios.post("/api/logout");
    setAuthenticated(false);
    setUserName("");
    setMessage("Logged out.");
  };

  const handlePurchaseSubmit = async (event) => {
    event.preventDefault();
    try {
      await axios.post("/api/purchased", purchaseForm);
      setMessage("Purchased part recorded.");
      setPurchaseForm({ P_Name: "", quantity: 1, unit_price: 0 });
      await loadPurchases();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to create purchase.");
    }
  };

  const handleStockInSubmit = async (event) => {
    event.preventDefault();
    try {
      await axios.post("/api/stock-in", stockInForm);
      setMessage("Stock-in operation saved.");
      setStockInForm({ P_id: "", date: "", quantity: 1 });
      await loadStockIns();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to save stock-in.");
    }
  };

  const handleStockOutSubmit = async (event) => {
    event.preventDefault();
    try {
      await axios.post("/api/stock-out", stockOutForm);
      setMessage("Stock-out operation saved.");
      setStockOutForm({ P_id: "", date: "", quantity: 1 });
      await loadStockOuts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to save stock-out.");
    }
  };

  const purchaseOptions = useMemo(
    () => purchases.map((item) => ({ label: `${item.P_Name} (#${item.P_id})`, value: item.P_id })),
    [purchases]
  );

  if (loading) {
    return <div className="min-h-screen bg-slate-100 p-6">Loading...</div>;
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
          <h1 className="text-2xl font-semibold text-slate-900">Garage Service Login</h1>
          <p className="mt-2 text-sm text-slate-500">Use your username/password to access inventory management.</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                authMode === "login" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                authMode === "register" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              Register
            </button>
          </div>
          <form className="mt-6 space-y-4" onSubmit={authMode === "login" ? handleLogin : handleRegister}>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Username</span>
              <input
                type="text"
                className={fieldClass}
                value={authMode === "login" ? loginData.userName : registerData.userName}
                onChange={(e) =>
                  authMode === "login"
                    ? setLoginData({ ...loginData, userName: e.target.value })
                    : setRegisterData({ ...registerData, userName: e.target.value })
                }
                required
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <input
                type="password"
                className={fieldClass}
                value={authMode === "login" ? loginData.password : registerData.password}
                onChange={(e) =>
                  authMode === "login"
                    ? setLoginData({ ...loginData, password: e.target.value })
                    : setRegisterData({ ...registerData, password: e.target.value })
                }
                required
              />
            </label>
            <button type="submit" className={buttonClass}>
              {authMode === "login" ? "Sign in" : "Register"}
            </button>
          </form>
          {message && <p className="mt-4 text-sm text-red-600">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-lg sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">Garage Inventory Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600">Welcome back, {userName}. Manage purchases, stock-in, stock-out, and reports.</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleLogout} className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
              Logout
            </button>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap gap-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                activeTab === tab.id ? "bg-indigo-600 text-white" : "bg-white text-slate-700 shadow-sm"
              }`}
            >
              {tab.title}
            </button>
          ))}
        </div>

        {message && <div className="mb-6 rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-slate-800 shadow-sm">{message}</div>}

        {activeTab === "purchased" && (
          <section className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Record Purchased Spare Parts</h2>
              <form className="mt-5 space-y-4" onSubmit={handlePurchaseSubmit}>
                <label className="block">
                  <span className="text-sm text-slate-700">Part Name</span>
                  <input
                    value={purchaseForm.P_Name}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, P_Name: e.target.value })}
                    className={fieldClass}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-slate-700">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    value={purchaseForm.quantity}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: Number(e.target.value) })}
                    className={fieldClass}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-slate-700">Unit Price</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={purchaseForm.unit_price}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, unit_price: Number(e.target.value) })}
                    className={fieldClass}
                    required
                  />
                </label>
                <button type="submit" className={buttonClass}>
                  Save Purchase
                </button>
              </form>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Purchased Spare Parts</h2>
              <div className="mt-5 space-y-4">
                {purchases.length === 0 ? (
                  <p className="text-slate-500">No purchased parts recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {purchases.map((part) => (
                      <div key={part.P_id} className="rounded-2xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-slate-900">{part.P_Name}</p>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">#{part.P_id}</span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">Quantity: {part.quantity}</p>
                        <p className="text-sm text-slate-600">Unit Price: ₦{Number(part.unit_price).toFixed(2)}</p>
                        <p className="text-sm text-slate-600">Total Price: ₦{Number(part.total_price).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === "stock-in" && (
          <section className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Stock In Operation</h2>
              <form className="mt-5 space-y-4" onSubmit={handleStockInSubmit}>
                <label className="block">
                  <span className="text-sm text-slate-700">Purchased Part</span>
                  <select
                    className={fieldClass}
                    value={stockInForm.P_id}
                    onChange={(e) => setStockInForm({ ...stockInForm, P_id: e.target.value })}
                    required
                  >
                    <option value="">Select part</option>
                    {purchaseOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm text-slate-700">Date</span>
                  <input
                    type="date"
                    className={fieldClass}
                    value={stockInForm.date}
                    onChange={(e) => setStockInForm({ ...stockInForm, date: e.target.value })}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-slate-700">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    className={fieldClass}
                    value={stockInForm.quantity}
                    onChange={(e) => setStockInForm({ ...stockInForm, quantity: Number(e.target.value) })}
                    required
                  />
                </label>
                <button type="submit" className={buttonClass}>
                  Save Stock In
                </button>
              </form>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Stock In History</h2>
              <div className="mt-5 space-y-3">
                {stockIns.length === 0 ? (
                  <p className="text-slate-500">No stock-in records found.</p>
                ) : (
                  stockIns.map((item) => (
                    <div key={item.in_id} className="rounded-2xl border border-slate-200 p-4">
                      <p className="font-semibold text-slate-900">{item.P_Name}</p>
                      <p className="text-sm text-slate-600">Date: {item.date}</p>
                      <p className="text-sm text-slate-600">Quantity: {item.quantity}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === "stock-out" && (
          <section className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Stock Out Operation</h2>
              <form className="mt-5 space-y-4" onSubmit={handleStockOutSubmit}>
                <label className="block">
                  <span className="text-sm text-slate-700">Purchased Part</span>
                  <select
                    className={fieldClass}
                    value={stockOutForm.P_id}
                    onChange={(e) => setStockOutForm({ ...stockOutForm, P_id: e.target.value })}
                    required
                  >
                    <option value="">Select part</option>
                    {purchaseOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm text-slate-700">Date</span>
                  <input
                    type="date"
                    className={fieldClass}
                    value={stockOutForm.date}
                    onChange={(e) => setStockOutForm({ ...stockOutForm, date: e.target.value })}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-slate-700">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    className={fieldClass}
                    value={stockOutForm.quantity}
                    onChange={(e) => setStockOutForm({ ...stockOutForm, quantity: Number(e.target.value) })}
                    required
                  />
                </label>
                <button type="submit" className={buttonClass}>
                  Save Stock Out
                </button>
              </form>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Stock Out History</h2>
              <div className="mt-5 space-y-3">
                {stockOuts.length === 0 ? (
                  <p className="text-slate-500">No stock-out records found.</p>
                ) : (
                  stockOuts.map((item) => (
                    <div key={item.Out_id} className="rounded-2xl border border-slate-200 p-4">
                      <p className="font-semibold text-slate-900">{item.P_Name}</p>
                      <p className="text-sm text-slate-600">Date: {item.date}</p>
                      <p className="text-sm text-slate-600">Quantity: {item.quantity}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === "reports" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Daily Stock Report</h2>
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="font-semibold text-slate-800">Stock In</h3>
                  {reports.daily?.stockIn?.length ? (
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {reports.daily.stockIn.map((item) => (
                        <li key={item.date}>
                          {item.date}: {item.total_in} units
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-slate-500">No daily stock-in data.</p>
                  )}
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="font-semibold text-slate-800">Stock Out</h3>
                  {reports.daily?.stockOut?.length ? (
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {reports.daily.stockOut.map((item) => (
                        <li key={item.date}>
                          {item.date}: {item.total_out} units
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-slate-500">No daily stock-out data.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Monthly Stock Report</h2>
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="font-semibold text-slate-800">Stock In</h3>
                  {reports.monthly?.stockIn?.length ? (
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {reports.monthly.stockIn.map((item) => (
                        <li key={item.month}>
                          {item.month}: {item.total_in} units
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-slate-500">No monthly stock-in data.</p>
                  )}
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="font-semibold text-slate-800">Stock Out</h3>
                  {reports.monthly?.stockOut?.length ? (
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {reports.monthly.stockOut.map((item) => (
                        <li key={item.month}>
                          {item.month}: {item.total_out} units
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-slate-500">No monthly stock-out data.</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default App;
