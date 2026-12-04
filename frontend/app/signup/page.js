
"use client";

import { useState } from "react";
import Link from "next/link";

export default function SignupPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSignup = async (e) => {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/auth/signup`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        password,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.error || "Signup failed");
                return;
            }

            setMessage("Signup successful! You can now log in.");

            setName("");
            setEmail("");
            setPassword("");

        } catch (error) {
            setMessage(
                "Cannot connect to backend. Please check whether Spring Boot is running."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main style={styles.container}>
            <div style={styles.card}>
                <h1 style={styles.heading}>Create Account</h1>

                <p style={styles.subtitle}>
                    Sign up to use your AI Chatbot
                </p>

                <form onSubmit={handleSignup} style={styles.form}>
                    <input
                        type="text"
                        placeholder="Full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        style={styles.input}
                    />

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
                        placeholder="Password (minimum 6 characters)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                        style={styles.input}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        style={styles.button}
                    >
                        {loading ? "Creating account..." : "Sign Up"}
                    </button>
                </form>

                {message && (
                    <p style={styles.message}>{message}</p>
                )}

                <p style={styles.footer}>
                    Already have an account?{" "}
                    <Link href="/login" style={styles.link}>
                        Login
                    </Link>
                </p>

                <p style={styles.footer}>
                    <Link href="/" style={styles.link}>
                        Back to Chatbot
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
