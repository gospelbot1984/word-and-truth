import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { supabase } from './lib/supabase';
import './App.css';

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

function App() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authMessage, setAuthMessage] = useState('');
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleGoogleSignIn() {
    setAuthMessage('');

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      setAuthMessage(error.message);
    }
  }
  async function handleAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthMessage('');

    const { data, error } =
      authMode === 'signup'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setAuthMessage(error.message);
      return;
    }

    if (data.session) {
      setUser(data.user);
      setAuthMessage('Welcome to WORD & TRUTH!');
    } else {
      setAuthMessage('Please check your email to confirm your account.');
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmed = question.trim();
    if (!trimmed || isLoading) return;

    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: trimmed,
      },
    ]);

    setQuestion('');
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('gospelbot', {
        body: { message: trimmed },
      });

      if (error) throw error;

      if (!data?.reply) {
        throw new Error(data?.error || 'No AI response received.');
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
        },
      ]);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.';

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Sorry, I couldn't generate an answer: ${message}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  if (!user) {
    return (
      <main className="auth-screen">
        <div className="auth-card">
          <h1>WORD & TRUTH</h1>
          <p>Rooted in Scripture. Centered on Christ.</p>

          <h2>
            {authMode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h2>

          <button type="button" onClick={handleGoogleSignIn}>
            Continue with Google
          </button>

          <p>Or continue with email</p>

          <form onSubmit={handleAuth}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              required
            />

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
            />

            <button type="submit">
              {authMode === 'signup' ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p>{authMessage}</p>

          <button
            type="button"
            onClick={() =>
              setAuthMode(authMode === 'signin' ? 'signup' : 'signin')
            }
          >
            {authMode === 'signin'
              ? 'Create a new account'
              : 'Already have an account? Sign in'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="study-app">
      <aside className="study-sidebar">
        <a className="study-brand" href="/">
          <span>✝</span> WORD & TRUTH
        </a>

        <button className="new-study">＋ New Bible Study</button>

        <div className="sidebar-label">YOUR STUDIES</div>
        <div className="study-history">
          {messages.length === 0 ? (
            <p>Your recent studies will appear here.</p>
          ) : (
            messages.slice(-5).map((message, index) => (
              <div className="history-item" key={index}>
                {message.content.slice(0, 30)}
                {message.content.length > 30 ? '…' : ''}
              </div>
            ))
          )}
        </div>

        <div className="sidebar-bottom">
          <a href="#scripture">Scripture First</a>
          <p>Christ-centered. Bible-rooted.</p>
        </div>
      </aside>

      <section className="study-main">
        <header className="study-header">
          <div>
            <span className="header-eyebrow">
              YOUR SPACE FOR BIBLICAL GROWTH
            </span>
            <h1>Bible Study & Reflection</h1>
          </div>
          <span className="scripture-tag">✝ Scripture is our foundation</span>
        </header>

        <div className="study-content">
          {messages.length === 0 ? (
            <div className="welcome-study">
              <div className="welcome-symbol">✝</div>
              <span className="welcome-eyebrow">WELCOME TO WORD & TRUTH</span>
              <h2>
                Let's explore
                <br />
                <em>God's Word together.</em>
              </h2>
              <p>
                Ask a question, explore a Bible passage, or reflect on what
                Scripture teaches. Every study begins with the Word.
              </p>

              <div className="suggested-questions">
                <button
                  onClick={() =>
                    setQuestion('What does it mean to follow Jesus?')
                  }
                >
                  What does it mean to follow Jesus?
                </button>
                <button
                  onClick={() => setQuestion('Help me understand Romans 8.')}
                >
                  Help me understand Romans 8.
                </button>
                <button
                  onClick={() => setQuestion('How can I grow in my faith?')}
                >
                  How can I grow in my faith?
                </button>
              </div>
            </div>
          ) : (
            <div className="conversation">
              {messages.map((message, index) => (
                <div
                  className={
                    message.role === 'user'
                      ? 'user-message'
                      : 'assistant-message'
                  }
                  key={index}
                >
                  <span>
                    {message.role === 'user' ? 'YOU' : 'WORD & TRUTH'}
                  </span>

                  {message.role === 'assistant' ? (
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  ) : (
                    <p>{message.content}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="study-composer">
          <form onSubmit={handleSubmit}>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about Scripture..."
              rows={2}
            />
            <div className="composer-bottom">
              <span>Let Scripture guide the conversation.</span>
              <button type="submit" disabled={!question.trim() || isLoading}>
                {isLoading ? 'Thinking...' : 'Send →'}
              </button>
            </div>
          </form>
        </div>

        <footer className="study-footer">
          WORD & TRUTH · ROOTED IN SCRIPTURE · CENTERED ON CHRIST
        </footer>
      </section>
    </main>
  );
}

export default App;
