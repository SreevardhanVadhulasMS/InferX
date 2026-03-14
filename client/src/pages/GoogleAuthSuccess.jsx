import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function GoogleAuthSuccess() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  useEffect(() => {
    const token = params.get("token");
    const user  = params.get("user");

    if (token) {
      localStorage.setItem("inferx_token", token);
    }

    if (user) {
      localStorage.setItem("inferx_user", user);
    }

    setTimeout(() => {
      navigate("/app", { replace: true });
    }, 0);
  }, []);

  return <p>Signing you in with Google...</p>;
}