import { useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import testing from "../testing.png";

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/users/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Login failed");
      }

      const data = await response.json();

      sessionStorage.setItem("user", JSON.stringify(data));
      onLogin(data);

      toast.success("Login successful");

      if (data.role === "admin") navigate("/admin");
      else if (data.role === "tester") navigate("/tester");
      else navigate("/user");
    } catch (error) {
      toast.error("Invalid email or password");
    }
  };

  return (
    <div className="login-page">
      <div className="image-bg">
        <div className="login-message">Testing Requirement Tracker</div>

        <div className="login-subtext">
          Assign testing needs, track progress efficiently in one unified
          platform
        </div>

        <img
          src={testing}
          alt="login"
          height="250px"
          style={{ borderRadius: "20px" }}
        />
      </div>

      <div className="login-div">
        <div className="login-card">
          <div>
            <h1>Login</h1>
          </div>

          <form onSubmit={handleLogin}>
            <input
              type="email"
              placeholder="Enter Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Enter Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit">Login</button>
            </div>
          </form>

          <p>ADMIN: john@gmail.com | 12345</p>
          <p>USER: ram@gmail.com | 12345</p>
          <p>TESTER: priya@gmail.com | 12345</p>
        </div>
      </div>
    </div>
  );
}

export default Login;