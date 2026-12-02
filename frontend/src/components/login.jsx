import { useState } from "react";
import { useNavigate } from "react-router";
import api from "../api.js";

const Login = () => {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));

    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      if (isSignup) {
        await api.post("/auth/signup", { name, email, password });
        setIsSignup(false);
        setSuccess("Account created. Log in with your email and password.");
      } else {
        const response = await api.post("/auth/login", { email, password });
        localStorage.setItem("token", response.data.token);
        sessionStorage.setItem("isAuthenticated", "true");
        sessionStorage.setItem("currentUserEmail", response.data.user.email);
        navigate("/home", { replace: true });
      }
    } catch (requestError) {
      if (requestError.response?.data?.message) {
        setError(requestError.response.data.message);
      } else if (requestError.code === "ERR_NETWORK") {
        setError("Cannot connect to the server. Check that the backend is running and try again.");
      } else {
        setError(isSignup ? "Unable to create your account. Please try again." : "Unable to log in. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gray-100 p-4">
      <form className=" rounded-2xl w-full max-w-sm space-y-4 border border-gray-400 bg-gray-100 p-6" onSubmit={handleSubmit}>
        
        <h1 className="text-2xl font-semibold text-center">
          {isSignup ? "Create your account" : "PulseWorks AI"}
        </h1>

        {isSignup && (
          <div className="space-y-1">
            <label className="block text-sm" htmlFor="name">Name</label>
            <input
              className="w-full rounded border border-gray-400 p-2"
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              placeholder="Your name"
            />
          </div>
        )}
            
        <div className="space-y-1">
          <label className="block text-sm" htmlFor="email">Email</label>
          <input
            className="w-full rounded border border-gray-400 p-2"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="name@college.edu "
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm" htmlFor="password">Password</label>
          <input
            className="w-full rounded border border-gray-400 p-2"
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={isSignup ? 8 : undefined}
            placeholder={isSignup ? "At least 8 characters" : "Your password"}
          />
        </div>

        {success && <p className="text-sm text-green-700" role="status">{success}</p>}
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

        <button
          className="w-full rounded bg-gray-800 p-2 text-white hover:bg-gray-700"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? (isSignup ? "Creating account..." : "Logging in...")
            : (isSignup ? "Create account" : "Log in")}
        </button>

        <p className="text-center text-xs">
          {isSignup ? "Already have an account? " : "New here? "}
          <button
            className="font-semibold underline"
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              setIsSignup((current) => !current);
              setError("");
              setSuccess("");
            }}
          >
            {isSignup ? "Log in" : "Create an account"}
          </button>
        </p>
    
      </form>
    </main>
  )
}

export default Login
