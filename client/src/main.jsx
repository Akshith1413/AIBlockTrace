import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Box,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  KeyRound,
  LogOut,
  PackagePlus,
  RefreshCw,
  Route,
  Search,
  Send,
  ShieldCheck,
  Truck,
  Users
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { apiClient } from './api.js';
import './styles.css';

const navItems = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'products', label: 'Products', icon: Box },
  { id: 'workflows', label: 'Workflows', icon: Route },
  { id: 'ledger', label: 'Ledger', icon: ShieldCheck },
  { id: 'alerts', label: 'AI Alerts', icon: AlertTriangle }
];

function App() {
  const [token, setToken] = React.useState(() => localStorage.getItem('trace_token') || '');
  const [user, setUser] = React.useState(() => {
    const stored = localStorage.getItem('trace_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [view, setView] = React.useState('overview');
  const [state, setState] = React.useState({
    loading: false,
    overview: null,
    products: [],
    transactions: [],
    alerts: [],
    documents: [],
    ledger: null,
    message: ''
  });

  const client = React.useMemo(() => apiClient(token), [token]);

  const refresh = React.useCallback(async () => {
    if (!token) return;
    setState((prev) => ({ ...prev, loading: true }));
    const [overview, products, transactions, alerts, documents, ledger] = await Promise.all([
      client.get('/api/overview'),
      client.get('/api/products'),
      client.get('/api/transactions'),
      client.get('/api/ai/alerts'),
      client.get('/api/documents'),
      client.get('/api/audit/ledger').catch(() => null)
    ]);
    setState((prev) => ({
      ...prev,
      loading: false,
      overview,
      products: products.products,
      transactions: transactions.transactions,
      alerts: alerts.alerts,
      documents: documents.documents,
      ledger,
      message: ''
    }));
  }, [client, token]);

  React.useEffect(() => {
    refresh().catch((error) => {
      setState((prev) => ({ ...prev, loading: false, message: error.message }));
    });
  }, [refresh]);

  async function handleLogin(credentials) {
    const result = await apiClient().post('/api/auth/login', credentials);
    localStorage.setItem('trace_token', result.token);
    localStorage.setItem('trace_user', JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
  }

  function logout() {
    localStorage.removeItem('trace_token');
    localStorage.removeItem('trace_user');
    setToken('');
    setUser(null);
  }

  async function runWorkflow(workflow) {
    setState((prev) => ({ ...prev, message: '' }));
    try {
      await workflow();
      await refresh();
      setState((prev) => ({ ...prev, message: 'Workflow committed to the ledger.' }));
    } catch (error) {
      setState((prev) => ({ ...prev, message: error.message }));
    }
  }

  if (!token || !user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const ActiveIcon = navItems.find((item) => item.id === view)?.icon || BarChart3;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <ShieldCheck size={26} />
          <div>
            <strong>TraceAI Ledger</strong>
            <span>{user.org}</span>
          </div>
        </div>
        <nav>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={view === item.id ? 'active' : ''}
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                title={item.label}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <button className="ghost" type="button" onClick={logout} title="Sign out">
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <div className="eyebrow">
              <ActiveIcon size={15} />
              <span>{view}</span>
            </div>
            <h1>AI-Powered Blockchain Traceability</h1>
          </div>
          <div className="top-actions">
            <span className={`status ${state.overview?.ledger?.valid ? 'good' : 'bad'}`}>
              {state.overview?.ledger?.valid ? 'Ledger valid' : 'Ledger pending'}
            </span>
            <button type="button" onClick={refresh} disabled={state.loading} title="Refresh data">
              <RefreshCw size={17} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {state.message && <div className="notice">{state.message}</div>}

        {view === 'overview' && (
          <Overview
            overview={state.overview}
            products={state.products}
            transactions={state.transactions}
          />
        )}
        {view === 'products' && <Products products={state.products} documents={state.documents} />}
        {view === 'workflows' && (
          <Workflows
            client={client}
            products={state.products}
            runWorkflow={runWorkflow}
          />
        )}
        {view === 'ledger' && <Ledger ledger={state.ledger} transactions={state.transactions} />}
        {view === 'alerts' && <Alerts alerts={state.alerts} />}
      </main>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [email, setEmail] = React.useState('admin@trace.local');
  const [password, setPassword] = React.useState('admin12345');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onLogin({ email, password });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="login-panel">
        <div className="brand login-brand">
          <ShieldCheck size={30} />
          <div>
            <strong>TraceAI Ledger</strong>
            <span>Secure supply chain console</span>
          </div>
        </div>
        <form onSubmit={submit}>
          <label>
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" />
          </label>
          <label>
            Password
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" disabled={busy}>
            <KeyRound size={18} />
            <span>{busy ? 'Signing in' : 'Sign in'}</span>
          </button>
        </form>
      </section>
    </main>
  );
}

function Overview({ overview, products, transactions }) {
  if (!overview) {
    return <EmptyState label="Loading overview" />;
  }

  const chartData = Object.entries({
    low: overview.riskCounts.low || 0,
    medium: overview.riskCounts.medium || 0,
    high: overview.riskCounts.high || 0,
    critical: overview.riskCounts.critical || 0
  }).map(([name, value]) => ({ name, value }));

  return (
    <section className="grid overview-grid">
      <Metric icon={Box} label="Products" value={overview.products} tone="teal" />
      <Metric icon={Activity} label="Transactions" value={overview.transactions} tone="indigo" />
      <Metric icon={FileUp} label="Documents" value={overview.documents} tone="amber" />
      <Metric icon={AlertTriangle} label="Open alerts" value={overview.activeAlerts} tone="rose" />

      <div className="panel wide">
        <div className="panel-title">
          <BarChart3 size={18} />
          <h2>Risk Distribution</h2>
        </div>
        <div className="chart-frame">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#2563eb" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <Truck size={18} />
          <h2>Latest Products</h2>
        </div>
        <div className="list">
          {products.slice(0, 5).map((product) => (
            <div className="list-row" key={product.id}>
              <strong>{product.name}</strong>
              <span>{product.status} · {product.ownerOrg}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <ClipboardCheck size={18} />
          <h2>Recent Ledger Writes</h2>
        </div>
        <div className="list">
          {transactions.slice(0, 5).map((transaction) => (
            <div className="list-row" key={transaction.id}>
              <strong>{transaction.type}</strong>
              <span>{transaction.riskLevel} risk · {transaction.actorOrg}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Metric({ icon: Icon, label, value, tone }) {
  return (
    <div className={`metric ${tone}`}>
      <Icon size={21} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Products({ products, documents }) {
  const [query, setQuery] = React.useState('');
  const filtered = products.filter((product) => {
    const text = `${product.name} ${product.sku} ${product.batchId} ${product.ownerOrg}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  return (
    <section className="stack">
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search product, SKU, batch, owner"
          />
        </div>
        <span className="muted">{filtered.length} visible</span>
      </div>
      <div className="product-grid">
        {filtered.map((product) => (
          <article className="product-card" key={product.id}>
            <header>
              <div>
                <h2>{product.name}</h2>
                <span>{product.sku} · {product.batchId}</span>
              </div>
              <strong>{product.status}</strong>
            </header>
            <dl>
              <div>
                <dt>Owner</dt>
                <dd>{product.ownerOrg}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{product.currentLocation}</dd>
              </div>
              <div>
                <dt>Cold range</dt>
                <dd>{product.temperatureMin}-{product.temperatureMax}C</dd>
              </div>
              <div>
                <dt>Events</dt>
                <dd>{product.events.length}</dd>
              </div>
            </dl>
            <ol className="timeline">
              {product.events.slice(-4).reverse().map((event) => (
                <li key={event.id}>
                  <span>{event.type}</span>
                  <small>{event.location || event.toOrg || event.actorOrg}</small>
                </li>
              ))}
            </ol>
            <footer>
              <span>{product.documents.length} linked hashes</span>
              <span>{documents.filter((doc) => doc.productId === product.id).length} files</span>
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}

function Workflows({ client, products, runWorkflow }) {
  return (
    <section className="workflow-grid">
      <RegisterProductForm runWorkflow={runWorkflow} client={client} />
      <ShipmentForm runWorkflow={runWorkflow} client={client} products={products} />
      <TransferForm runWorkflow={runWorkflow} client={client} products={products} />
      <DocumentForm runWorkflow={runWorkflow} client={client} products={products} />
    </section>
  );
}

function RegisterProductForm({ client, runWorkflow }) {
  const [form, setForm] = React.useState({
    name: '',
    sku: '',
    batchId: '',
    origin: '',
    expectedRoute: '',
    temperatureMin: 2,
    temperatureMax: 8,
    valueUsd: 0
  });

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <WorkflowPanel title="Register Product" icon={PackagePlus}>
      <form onSubmit={(event) => {
        event.preventDefault();
        runWorkflow(() => client.post('/api/products', {
          ...form,
          expectedRoute: form.expectedRoute.split(',').map((item) => item.trim()).filter(Boolean)
        }));
      }}>
        <input value={form.name} onChange={set('name')} placeholder="Product name" required />
        <input value={form.sku} onChange={set('sku')} placeholder="SKU" required />
        <input value={form.batchId} onChange={set('batchId')} placeholder="Batch ID" required />
        <input value={form.origin} onChange={set('origin')} placeholder="Origin" required />
        <input value={form.expectedRoute} onChange={set('expectedRoute')} placeholder="Route checkpoints separated by comma" />
        <div className="split">
          <input value={form.temperatureMin} onChange={set('temperatureMin')} type="number" placeholder="Min C" />
          <input value={form.temperatureMax} onChange={set('temperatureMax')} type="number" placeholder="Max C" />
        </div>
        <input value={form.valueUsd} onChange={set('valueUsd')} type="number" placeholder="Declared value USD" />
        <SubmitButton icon={Send} label="Commit product" />
      </form>
    </WorkflowPanel>
  );
}

function ShipmentForm({ client, products, runWorkflow }) {
  const [form, setForm] = React.useState({
    productId: '',
    location: '',
    temperatureC: '',
    status: 'In Transit',
    notes: ''
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <WorkflowPanel title="Shipment Checkpoint" icon={Truck}>
      <form onSubmit={(event) => {
        event.preventDefault();
        runWorkflow(() => client.post(`/api/products/${form.productId}/events`, form));
      }}>
        <ProductSelect products={products} value={form.productId} onChange={set('productId')} />
        <input value={form.location} onChange={set('location')} placeholder="Checkpoint location" required />
        <div className="split">
          <input value={form.temperatureC} onChange={set('temperatureC')} type="number" step="0.1" placeholder="Temp C" required />
          <input value={form.status} onChange={set('status')} placeholder="Status" />
        </div>
        <input value={form.notes} onChange={set('notes')} placeholder="Notes" />
        <SubmitButton icon={Send} label="Add checkpoint" />
      </form>
    </WorkflowPanel>
  );
}

function TransferForm({ client, products, runWorkflow }) {
  const [form, setForm] = React.useState({
    productId: '',
    toOrg: '',
    location: '',
    notes: ''
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <WorkflowPanel title="Transfer Ownership" icon={Users}>
      <form onSubmit={(event) => {
        event.preventDefault();
        runWorkflow(() => client.post(`/api/products/${form.productId}/transfer`, form));
      }}>
        <ProductSelect products={products} value={form.productId} onChange={set('productId')} />
        <input value={form.toOrg} onChange={set('toOrg')} placeholder="Target organization" required />
        <input value={form.location} onChange={set('location')} placeholder="Location" />
        <input value={form.notes} onChange={set('notes')} placeholder="Notes" />
        <SubmitButton icon={Send} label="Transfer" />
      </form>
    </WorkflowPanel>
  );
}

function DocumentForm({ client, products, runWorkflow }) {
  const [productId, setProductId] = React.useState('');
  const [kind, setKind] = React.useState('certificate');
  const [file, setFile] = React.useState(null);

  return (
    <WorkflowPanel title="Attach Document Hash" icon={FileUp}>
      <form onSubmit={(event) => {
        event.preventDefault();
        runWorkflow(() => {
          const body = new FormData();
          body.append('kind', kind);
          body.append('file', file);
          return client.postForm(`/api/products/${productId}/documents`, body);
        });
      }}>
        <ProductSelect products={products} value={productId} onChange={(event) => setProductId(event.target.value)} />
        <input value={kind} onChange={(event) => setKind(event.target.value)} placeholder="Document kind" />
        <input onChange={(event) => setFile(event.target.files?.[0] || null)} type="file" required />
        <SubmitButton icon={FileUp} label="Hash and link" />
      </form>
    </WorkflowPanel>
  );
}

function ProductSelect({ products, value, onChange }) {
  return (
    <select value={value} onChange={onChange} required>
      <option value="">Select product</option>
      {products.map((product) => (
        <option key={product.id} value={product.id}>
          {product.name} · {product.batchId}
        </option>
      ))}
    </select>
  );
}

function WorkflowPanel({ title, icon: Icon, children }) {
  return (
    <div className="panel workflow-panel">
      <div className="panel-title">
        <Icon size={18} />
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function SubmitButton({ icon: Icon, label }) {
  return (
    <button type="submit">
      <Icon size={17} />
      <span>{label}</span>
    </button>
  );
}

function Ledger({ ledger, transactions }) {
  return (
    <section className="stack">
      <div className="panel ledger-status">
        <div className="panel-title">
          {ledger?.valid ? <CheckCircle2 size={19} /> : <AlertTriangle size={19} />}
          <h2>Ledger Verification</h2>
        </div>
        <dl>
          <div>
            <dt>Status</dt>
            <dd>{ledger?.valid ? 'Valid' : 'Unavailable'}</dd>
          </div>
          <div>
            <dt>Height</dt>
            <dd>{ledger?.height || 0}</dd>
          </div>
          <div>
            <dt>Latest hash</dt>
            <dd className="hash">{ledger?.latestBlock?.hash || 'Pending'}</dd>
          </div>
        </dl>
      </div>
      <TransactionTable transactions={transactions} />
    </section>
  );
}

function TransactionTable({ transactions }) {
  return (
    <div className="panel">
      <div className="panel-title">
        <ClipboardCheck size={18} />
        <h2>Transactions</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Risk</th>
              <th>Actor</th>
              <th>Product</th>
              <th>Block</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>{transaction.type}</td>
                <td><span className={`pill ${transaction.riskLevel}`}>{transaction.riskLevel}</span></td>
                <td>{transaction.actorOrg}</td>
                <td className="hash">{transaction.productId}</td>
                <td className="hash">{transaction.blockHash}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Alerts({ alerts }) {
  return (
    <section className="stack">
      {alerts.length === 0 && <EmptyState label="No active AI alerts" />}
      {alerts.map((alert) => (
        <article className="alert-row" key={alert.id}>
          <div>
            <span className={`pill ${alert.riskLevel}`}>{alert.riskLevel}</span>
            <h2>{alert.productName}</h2>
            <p>{alert.findings.join(' ')}</p>
          </div>
          <strong>{alert.riskScore}</strong>
        </article>
      ))}
    </section>
  );
}

function EmptyState({ label }) {
  return (
    <div className="empty">
      <CheckCircle2 size={24} />
      <span>{label}</span>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
