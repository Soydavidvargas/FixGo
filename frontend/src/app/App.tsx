import { BrowserRouter } from 'react-router-dom';
import { AppRouter } from '@/app/router';
import { AuthContext, DEFAULT_AUTH_VALUE, type AuthContextValue } from '@/contracts/auth.contract';
import { useAuthSession } from '@/hooks/useAuthSession';

export interface AppProps {
  authValue?: AuthContextValue;
}

export function App({ authValue }: AppProps) {
  return (
    <AuthContext.Provider value={authValue ?? DEFAULT_AUTH_VALUE}>
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export function ConnectedApp() {
  const auth = useAuthSession();
  return <App authValue={auth} />;
}
