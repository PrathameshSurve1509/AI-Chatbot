"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`,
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

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.error || "Login failed");
                return;
            }

            // Check whether backend returned a JWT token
            if (!data.token) {
                setMessage("Authentication token not received.");
                return;
            }

            // Save user information and JWT token
            sessionStorage.setItem(
                "loggedInUser",
                JSON.stringify({
                    id: data.id,
                    name: data.name,
                    email: data.email,
                    token: data.token,
                })
            );

            setMessage("Login successful!");

            router.replace("/chat");

        } catch (error) {
            setMessage(
                "Cannot complete login. Please check whether Spring Boot is running."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main style={styles.container}>
            <div style={styles.card}>
                <h1 style={styles.heading}>Welcome Back</h1>

                <p style={styles.subtitle}>
                    Login to your AI Chatbot
                </p>

                <form onSubmit={handleLogin} style={styles.form}>
                    <input
                        type="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={styles.input}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        style={styles.input}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        style={styles.button}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                {message && (
                    <p style={styles.message}>{message}</p>
                )}

                <p style={styles.footer}>
                    Don't have an account?{" "}
                    <Link href="/signup" style={styles.link}>
                        Sign Up
                    </Link>
                </p>
            </div>
        </main>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f4f4f9",
        padding: "20px",
    },
    card: {
        width: "100%",
        maxWidth: "400px",
        background: "white",
        padding: "30px",
        borderRadius: "12px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    },
    heading: {
        textAlign: "center",
        marginBottom: "10px",
        color: "#222",
    },
    subtitle: {
        textAlign: "center",
        color: "#666",
        marginBottom: "25px",
    },
    form: {
        display: "flex",
        flexDirection: "column",
        gap: "15px",
    },
    input: {
        padding: "12px",
        border: "1px solid #ccc",
        borderRadius: "6px",
        fontSize: "15px",
    },
    button: {
        padding: "12px",
        background: "#2563eb",
        color: "white",
        border: "none",
        borderRadius: "6px",
        fontSize: "16px",
        cursor: "pointer",
    },
    message: {
        textAlign: "center",
        marginTop: "18px",
        color: "#333",
    },
    footer: {
        textAlign: "center",
        marginTop: "20px",
        color: "#555",
    },
    link: {
        color: "#2563eb",
        textDecoration: "none",
        fontWeight: "bold",
    },
};