// Auth state lives in the shared package (one auth slice for every role of the single application).
import authReducer, { tokenLoaded, setCredentials, userUpdated, tokenRotated, logout, signedOut, resetAuth } from '@shared/auth/authSlice';

export { tokenLoaded, setCredentials, userUpdated, tokenRotated, logout, signedOut, resetAuth };
export type { AuthState, AuthStatus } from '@shared/auth/authSlice';
export default authReducer;
