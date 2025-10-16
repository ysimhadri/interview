# React Architecture Cheatsheet
## Modern Patterns & Performance Optimization

---

## ⚛️ Core Concepts

### React Hooks
```javascript
// useState - State management
const [count, setCount] = useState(0);

// useEffect - Side effects
useEffect(() => {
  // Effect
  return () => {
    // Cleanup
  };
}, [dependencies]);

// useContext - Global state
const value = useContext(MyContext);

// useReducer - Complex state logic
const [state, dispatch] = useReducer(reducer, initialState);

// useCallback - Memoize callbacks
const memoizedCallback = useCallback(
  () => doSomething(a, b),
  [a, b]
);

// useMemo - Memoize expensive computations
const memoizedValue = useMemo(
  () => computeExpensiveValue(a, b),
  [a, b]
);

// useRef - Persist values/DOM references
const inputRef = useRef(null);

// useLayoutEffect - Synchronous DOM updates
useLayoutEffect(() => {
  // Runs synchronously after DOM mutations
}, []);
```

### Custom Hooks
```javascript
// Data Fetching Hook
function useApi(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch(url);
        const json = await response.json();
        setData(json);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [url]);

  return { data, loading, error };
}

// Local Storage Hook
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}

// Debounce Hook
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}
```

---

## 🏗️ Component Patterns

### Container/Presentational Pattern
```javascript
// Container Component (Smart)
function UserListContainer() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers().then(data => {
      setUsers(data);
      setLoading(false);
    });
  }, []);

  return <UserList users={users} loading={loading} />;
}

// Presentational Component (Dumb)
function UserList({ users, loading }) {
  if (loading) return <Spinner />;
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

### Compound Components
```javascript
// Parent component with context
const TabsContext = React.createContext();

function Tabs({ children, defaultTab }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  
  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

// Child components
Tabs.List = function TabsList({ children }) {
  return <div className="tabs-list">{children}</div>;
};

Tabs.Tab = function Tab({ value, children }) {
  const { activeTab, setActiveTab } = useContext(TabsContext);
  return (
    <button
      className={activeTab === value ? 'active' : ''}
      onClick={() => setActiveTab(value)}
    >
      {children}
    </button>
  );
};

Tabs.Panel = function TabPanel({ value, children }) {
  const { activeTab } = useContext(TabsContext);
  if (activeTab !== value) return null;
  return <div className="tab-panel">{children}</div>;
};

// Usage
<Tabs defaultTab="tab1">
  <Tabs.List>
    <Tabs.Tab value="tab1">Tab 1</Tabs.Tab>
    <Tabs.Tab value="tab2">Tab 2</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="tab1">Content 1</Tabs.Panel>
  <Tabs.Panel value="tab2">Content 2</Tabs.Panel>
</Tabs>
```

### Render Props Pattern
```javascript
function MouseTracker({ render }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return render(position);
}

// Usage
<MouseTracker
  render={({ x, y }) => (
    <div>Mouse position: {x}, {y}</div>
  )}
/>
```

### Higher-Order Components (HOC)
```javascript
// withAuth HOC
function withAuth(Component) {
  return function AuthenticatedComponent(props) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    
    useEffect(() => {
      checkAuth().then(setIsAuthenticated);
    }, []);
    
    if (!isAuthenticated) {
      return <div>Please login...</div>;
    }
    
    return <Component {...props} />;
  };
}

// Usage
const ProtectedComponent = withAuth(MyComponent);
```

---

## 📦 State Management

### Redux Toolkit
```javascript
// Store setup
import { configureStore } from '@reduxjs/toolkit';
import userReducer from './userSlice';

export const store = configureStore({
  reducer: {
    user: userReducer,
  },
});

// Slice definition
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Async thunk
export const fetchUser = createAsyncThunk(
  'user/fetch',
  async (userId) => {
    const response = await api.getUser(userId);
    return response.data;
  }
);

// Slice
const userSlice = createSlice({
  name: 'user',
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
  reducers: {
    updateUser: (state, action) => {
      state.data = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export const { updateUser } = userSlice.actions;
export default userSlice.reducer;
```

### Zustand (Lightweight Alternative)
```javascript
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

const useStore = create(
  devtools(
    persist(
      (set) => ({
        bears: 0,
        increasePopulation: () => set((state) => ({ bears: state.bears + 1 })),
        removeAllBears: () => set({ bears: 0 }),
      }),
      { name: 'bear-storage' }
    )
  )
);

// Usage in component
function BearCounter() {
  const bears = useStore((state) => state.bears);
  const increasePopulation = useStore((state) => state.increasePopulation);
  
  return (
    <div>
      <h1>{bears} bears</h1>
      <button onClick={increasePopulation}>Add bear</button>
    </div>
  );
}
```

### Context API + useReducer
```javascript
// Context setup
const StateContext = createContext();
const DispatchContext = createContext();

// Reducer
function appReducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

// Provider
export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

// Custom hooks for consuming
export const useAppState = () => useContext(StateContext);
export const useAppDispatch = () => useContext(DispatchContext);
```

---

## 🚀 Performance Optimization

### React.memo
```javascript
// Memoize component to prevent unnecessary re-renders
const ExpensiveComponent = React.memo(
  function Component({ data }) {
    return <div>{/* Expensive rendering */}</div>;
  },
  (prevProps, nextProps) => {
    // Custom comparison function
    return prevProps.data.id === nextProps.data.id;
  }
);
```

### Code Splitting
```javascript
// Route-based splitting
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

// Component-based splitting
const HeavyComponent = lazy(() => import('./HeavyComponent'));

function MyComponent() {
  const [showHeavy, setShowHeavy] = useState(false);
  
  return (
    <div>
      <button onClick={() => setShowHeavy(true)}>Load Heavy Component</button>
      {showHeavy && (
        <Suspense fallback={<div>Loading...</div>}>
          <HeavyComponent />
        </Suspense>
      )}
    </div>
  );
}
```

### Virtualization
```javascript
// React Window for long lists
import { FixedSizeList } from 'react-window';

function VirtualList({ items }) {
  const Row = ({ index, style }) => (
    <div style={style}>
      {items[index].name}
    </div>
  );
  
  return (
    <FixedSizeList
      height={600}
      itemCount={items.length}
      itemSize={35}
      width="100%"
    >
      {Row}
    </FixedSizeList>
  );
}
```

### Optimizing Re-renders
```javascript
// Avoid inline functions
// Bad
<button onClick={() => handleClick(id)}>Click</button>

// Good
const handleButtonClick = useCallback(() => {
  handleClick(id);
}, [id]);
<button onClick={handleButtonClick}>Click</button>

// Avoid inline objects/arrays
// Bad
<Child style={{ color: 'red' }} />

// Good
const style = useMemo(() => ({ color: 'red' }), []);
<Child style={style} />

// Split contexts to prevent unnecessary renders
// Instead of one large context
const AppContext = createContext({ user, theme, settings });

// Use multiple specific contexts
const UserContext = createContext();
const ThemeContext = createContext();
const SettingsContext = createContext();
```

---

## 🧪 Testing Strategies

### React Testing Library
```javascript
// Component Testing
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

test('submits form with user input', async () => {
  const handleSubmit = jest.fn();
  render(<Form onSubmit={handleSubmit} />);
  
  const input = screen.getByLabelText('Name');
  const button = screen.getByRole('button', { name: 'Submit' });
  
  await userEvent.type(input, 'John Doe');
  await userEvent.click(button);
  
  await waitFor(() => {
    expect(handleSubmit).toHaveBeenCalledWith({ name: 'John Doe' });
  });
});

// Custom Hook Testing
import { renderHook, act } from '@testing-library/react';

test('useCounter increments count', () => {
  const { result } = renderHook(() => useCounter());
  
  expect(result.current.count).toBe(0);
  
  act(() => {
    result.current.increment();
  });
  
  expect(result.current.count).toBe(1);
});
```

### Integration Testing
```javascript
// Testing with Router and Redux
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';

function renderWithProviders(
  ui,
  {
    preloadedState = {},
    store = configureStore({ reducer, preloadedState }),
    ...renderOptions
  } = {}
) {
  function Wrapper({ children }) {
    return (
      <Provider store={store}>
        <MemoryRouter>
          {children}
        </MemoryRouter>
      </Provider>
    );
  }
  
  return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
}
```

---

## 🏭 Build & Deployment

### Vite Configuration
```javascript
// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({ open: true })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          state: ['@reduxjs/toolkit', 'react-redux'],
        }
      }
    }
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});
```

### Environment Variables
```javascript
// .env files
// .env.development
VITE_API_URL=http://localhost:3000
VITE_ENV=development

// .env.production
VITE_API_URL=https://api.production.com
VITE_ENV=production

// Usage
const apiUrl = import.meta.env.VITE_API_URL;
const isDev = import.meta.env.DEV;
const isProd = import.meta.env.PROD;
```

---

## 🎨 Styling Strategies

### CSS-in-JS (Styled Components)
```javascript
import styled from 'styled-components';

const Button = styled.button`
  background: ${props => props.primary ? 'blue' : 'white'};
  color: ${props => props.primary ? 'white' : 'blue'};
  padding: 0.5em 1em;
  border: 2px solid blue;
  border-radius: 3px;
  
  &:hover {
    background: ${props => props.primary ? 'darkblue' : '#f0f0f0'};
  }
`;

// Theme Provider
const theme = {
  colors: {
    primary: '#007bff',
    secondary: '#6c757d',
  },
  breakpoints: {
    mobile: '576px',
    tablet: '768px',
    desktop: '1024px',
  }
};

<ThemeProvider theme={theme}>
  <App />
</ThemeProvider>
```

### CSS Modules
```css
/* Button.module.css */
.button {
  padding: 0.5em 1em;
  border-radius: 3px;
}

.primary {
  background: blue;
  color: white;
}

.secondary {
  background: gray;
  color: white;
}
```

```javascript
import styles from './Button.module.css';

function Button({ primary, children }) {
  return (
    <button 
      className={`${styles.button} ${primary ? styles.primary : styles.secondary}`}
    >
      {children}
    </button>
  );
}
```

---

## 🔄 Data Fetching

### React Query (TanStack Query)
```javascript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Query
function useUser(userId) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
}

// Mutation
function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: updateUser,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['user', data.id] });
    },
    onError: (error) => {
      console.error('Update failed:', error);
    },
  });
}

// Usage
function UserProfile({ userId }) {
  const { data: user, isLoading, error } = useUser(userId);
  const updateUser = useUpdateUser();
  
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return (
    <div>
      <h1>{user.name}</h1>
      <button onClick={() => updateUser.mutate({ id: userId, name: 'New Name' })}>
        Update Name
      </button>
    </div>
  );
}
```

### SWR Alternative
```javascript
import useSWR from 'swr';

const fetcher = (url) => fetch(url).then(res => res.json());

function useUser(id) {
  const { data, error, isLoading, mutate } = useSWR(
    `/api/user/${id}`,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      refreshInterval: 60000, // 1 minute
    }
  );
  
  return {
    user: data,
    isLoading,
    isError: error,
    mutate,
  };
}
```

---

## 📱 Responsive Design

### Custom Hooks for Responsive
```javascript
// useMediaQuery Hook
function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  
  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    
    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);
  
  return matches;
}

// useBreakpoint Hook
function useBreakpoint() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const isTablet = useMediaQuery('(min-width: 769px) and (max-width: 1024px)');
  const isDesktop = useMediaQuery('(min-width: 1025px)');
  
  return { isMobile, isTablet, isDesktop };
}
```

---

## 🎯 Best Practices

### Folder Structure
```
src/
├── components/
│   ├── common/
│   ├── layout/
│   └── features/
├── hooks/
├── pages/
├── services/
├── store/
├── utils/
├── styles/
└── types/
```

### Error Boundaries
```javascript
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Error caught:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback || <h1>Something went wrong.</h1>;
    }
    
    return this.props.children;
  }
}
```

### TypeScript Integration
```typescript
// Component Props
interface ButtonProps {
  variant?: 'primary' | 'secondary';
  size?: 'small' | 'medium' | 'large';
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ 
  variant = 'primary',
  size = 'medium',
  onClick,
  children 
}) => {
  return (
    <button 
      className={`btn btn-${variant} btn-${size}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

// Custom Hook with TypeScript
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void] {
  // Implementation
}
```

---

## 🚀 Interview Quick Tips

### Common Performance Issues
1. Unnecessary re-renders (use memo, useMemo, useCallback)
2. Large bundle size (code splitting, tree shaking)
3. Blocking main thread (web workers, virtualization)
4. Memory leaks (cleanup effects, cancel requests)

### React 18 Features
- Automatic Batching
- Transitions API (startTransition)
- Suspense on server
- New Hooks (useId, useDeferredValue, useTransition)
- Concurrent Rendering

### Common Interview Questions
1. Virtual DOM vs Real DOM
2. Reconciliation process
3. Fiber architecture
4. State management strategies
5. SSR vs CSR vs SSG
6. Micro-frontends implementation