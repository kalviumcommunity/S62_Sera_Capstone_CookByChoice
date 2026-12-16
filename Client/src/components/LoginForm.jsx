import { useState, useEffect } from "react";
import axios from "axios";
import Logo from "../assets/logo.png";
import { Link, useNavigate } from "react-router-dom";

// Uses VITE_API_URL if set (Netlify / .env), otherwise falls back to local backend.
// If your project uses Create React App, replace the line below with:
//   const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const LoginForm = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [animate, setAnimate] = useState(false); // For transition effect
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setAnimate(true);
  }, []);

  // Google login
  const handleGoogleLogin = () => {
    window.location.href = `${API_URL}/auth/google`;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_URL}/api/users/login`, formData);
      localStorage.clear("setIng");
      localStorage.setItem("token", response.data.token);
      setIsError(false);
      setMessage("Login successful");
      navigate("/recipes");
    } catch (err) {
      setIsError(true);
      setMessage(
        err.response?.data?.message || err.response?.data?.error || "Incorrect email or password"
      );
      console.error("Login error:", err.response?.data || err.message);
    }
  };

  return (
    // FIX 1: h-screen -> min-h-screen (+ py-8) so the page can grow instead of clipping
    <div className="flex min-h-screen justify-center items-center bg-gray-100 py-8">
      <div
        // FIX 2: h-3/4 -> min-h-[75vh] so the card grows with its content.
        // overflow-hidden is kept because the slide-in animation needs it.
        className={`flex w-3/4 min-h-[75vh] shadow-lg rounded-lg overflow-hidden transform transition-all duration-700 ease-out ${
          animate ? "opacity-100 scale-100" : "opacity-0 scale-90"
        }`}
      >
        {/* Left Side - Welcome Section */}
        <div
          className={`w-1/2 flex flex-col justify-center items-center bg-cover bg-center p-10 text-brown-800 text-center transform transition-all duration-1000 ease-out ${
            animate
              ? "translate-x-0 opacity-100"
              : "-translate-x-full opacity-0"
          }`}
          style={{
            backgroundImage:
              "url('https://marketplace.canva.com/EAFyb0D3Y-A/1/0/900w/canva-brown-abstract-leaf-phone-wallpaper-Jh3lAgFhON0.jpg')",
          }}
        >
          <h1 className="text-4xl font-bold text-brown-900">Welcome Back!</h1>
          <p className="mt-4 text-lg text-brown-700">
            We are glad to see you again. Please login to continue.
          </p>
        </div>

        {/* Right Side - Login Form */}
        <div
          className={`w-1/2 flex justify-center items-center bg-white p-10 transform transition-all duration-1000 ease-out ${
            animate ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
          }`}
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white p-8 rounded-xl shadow-lg w-96 border border-gray-200"
          >
            <div className="flex justify-center mb-4">
              <img src={Logo} alt="Logo" className="w-12 h-12" />
            </div>

            <h2 className="text-2xl font-bold mb-5 text-center text-gray-800">
              Login
            </h2>
            <p className="text-center text-gray-500 mb-6">
              Welcome back! Please login to your account.
            </p>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email"
              required
              className="w-full p-3 border border-gray-300 bg-white text-gray-800 rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-brown-500 transition-all duration-300"
            />

            {/* Reserved height so the card doesn't jump when a message appears */}
            <p
              className={`min-h-[1.25rem] mb-1 ${
                isError ? "text-red-500" : "text-green-600"
              }`}
            >
              {message}
            </p>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Password"
              required
              className="w-full p-3 border border-gray-300 bg-white text-gray-800 rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-brown-500 transition-all duration-300"
            />

            <div className="flex justify-between items-center text-sm text-gray-600 mb-4">
              <div>
                <input type="checkbox" id="remember" className="mr-2" />
                <label htmlFor="remember">Remember Me</label>
              </div>
              <a href="#" className="text-brown-500 hover:underline">
                Forgot Password?
              </a>
            </div>

            <button
              type="submit"
              className="w-full bg-[#734128] text-white px-4 py-2 rounded-lg font-semibold transition hover:bg-brown-500 shadow-md"
            >
              Login
            </button>

            {/* FIX 3: type="button" so it no longer submits the login form.
                FIX 4: w-full to match the Login button.
                FIX 5: inline SVG logo replaces the huge base64 image and stray <hr /> */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="mt-4 flex items-center justify-center w-full bg-white text-gray-600 border border-gray-300 rounded-md px-4 py-2 shadow-md hover:bg-gray-100 transition duration-300"
            >
              <svg
                className="w-5 h-5 mr-2"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              Sign in with Google
            </button>

            <p className="text-center mt-4 text-gray-600">
              New User?{" "}
              <Link to={"/signup"} className="text-brown-500 hover:underline">
                Sign Up
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;