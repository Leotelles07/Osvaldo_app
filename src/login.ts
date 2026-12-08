import './login.css';
import { isAuthConfigured, signIn, signUp, watchAccount } from './auth/firebase';
import {
  describeAuthError,
  errorCode,
  hasErrors,
  validateSignIn,
  validateSignUp,
} from './auth/validation';
import { bindAuthForm } from './ui/authForm';

const $ = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Elemento #${id} não encontrado`);
  return element as T;
};

const loginScreen = $('screen-login');
const signupScreen = $('screen-signup');
const loginFormElement = $<HTMLFormElement>('login-form');
const signupFormElement = $<HTMLFormElement>('signup-form');
const loginForm = bindAuthForm(loginFormElement, 'Entrando…');
const signupForm = bindAuthForm(signupFormElement, 'Cadastrando…');
const gameUrl = new URL('../game/', import.meta.url).href;

function showAuth(screen: 'login' | 'signup'): void {
  const isSignup = screen === 'signup';
  loginScreen.classList.toggle('is-active', !isSignup);
  signupScreen.classList.toggle('is-active', isSignup);
  loginScreen.hidden = isSignup;
  signupScreen.hidden = !isSignup;
  (isSignup ? signupForm : loginForm).focusFirst();
}

async function submit(
  form: typeof loginForm,
  errors: ReturnType<typeof validateSignIn>,
  request: () => Promise<unknown>,
): Promise<void> {
  form.showMessage('');
  form.showErrors(errors);
  if (hasErrors(errors)) return;

  (document.activeElement as HTMLElement | null)?.blur();
  form.setBusy(true);
  try {
    await request();
    window.location.assign(gameUrl);
  } catch (error) {
    const failure = describeAuthError(errorCode(error));
    if (failure.field) form.showErrors({ [failure.field]: failure.message });
    else form.showMessage(failure.message);
  } finally {
    form.setBusy(false);
  }
}

loginFormElement.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = loginForm.values();
  void submit(loginForm, validateSignIn(values), () => signIn(values));
});

signupFormElement.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = signupForm.values();
  void submit(signupForm, validateSignUp(values), () => signUp(values));
});

$<HTMLButtonElement>('btn-go-login').addEventListener('click', () => showAuth('login'));
$<HTMLButtonElement>('btn-go-signup').addEventListener('click', () => showAuth('signup'));

if (!isAuthConfigured) {
  for (const form of [loginForm, signupForm]) {
    form.showMessage(describeAuthError('auth/not-configured').message);
  }
}

watchAccount((account) => {
  if (account) {
    window.location.replace(gameUrl);
    return;
  }
  showAuth('login');
});
