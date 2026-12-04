"use client";

import { useState, useEffect, useRef } from "react";
import MarkdownMessage from "../../components/MarkdownMessage";

export default function Home() {
  const [message, setMessage] = useState("");
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState("Not tested");
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(null);
  const [userName, setUserName] = useState("");
  const [historyError, setHistoryError] = useState("");

  // Chat management states
  const [openMenu, setOpenMenu] = useState(null);
  const [renameChatId, setRenameChatId] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [deleteChatId, setDeleteChatId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  // Copy response and scrolling
  const [copiedMessage, setCopiedMessage] = useState(null);
  const messagesRef = useRef(null);
  const copyTimer = useRef(null);

  const busy =
    loading ||
    actionLoading ||
    renameChatId !== null ||
    deleteChatId !== null;

  // Responsive sidebar
  useEffect(() => {
    setSidebarOpen(
      window.matchMedia("(min-width: 768px)").matches
    );

    return () => clearTimeout(copyTimer.current);
  }, []);

  const closeMobileSidebar = () => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  // Copy entire AI response
  const copyResponse = async (text, key) => {
    clearTimeout(copyTimer.current);

    try {
      await navigator.clipboard.writeText(text);

      setCopiedMessage({
        key,
        label: "Copied!",
      });

    } catch (error) {
      console.error("Copy response failed:", error);

      setCopiedMessage({
        key,
        label: "Copy failed",
      });
    }

    copyTimer.current = setTimeout(() => {
      setCopiedMessage(null);
    }, 2000);
  };

  // Logout user
  const logout = () => {
    sessionStorage.removeItem("loggedInUser");
    setToken(null);
    setChats([]);
    setActiveChat(null);

    window.location.replace("/login");
  };

  // Load authenticated user's chat history
  useEffect(() => {
    const loadChatHistory = async () => {
      try {
        const storedUser =
          sessionStorage.getItem("loggedInUser");

        if (!storedUser) {
          window.location.replace("/login");
          return;
        }

        let currentUser;

        try {
          currentUser = JSON.parse(storedUser);
        } catch {
          logout();
          return;
        }

        if (!currentUser?.token) {
          logout();
          return;
        }

        setUserName(currentUser.name || "User");

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/chat/history`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${currentUser.token}`,
            },
          }
        );

        if (response.status === 401) {
          logout();
          return;
        }

        if (!response.ok) {
          throw new Error("Could not load chat history");
        }

        const savedMessages = await response.json();

        const groupedChats = new Map();

        savedMessages.forEach((msg) => {
          const id = String(msg.chatId);

          if (!groupedChats.has(id)) {
            groupedChats.set(id, {
              id: id,
              title: "New Chat",
              hasSavedTitle: false,
              messages: [],
            });
          }

          const chat = groupedChats.get(id);

          // Use first user message as fallback title
          if (
            !chat.hasSavedTitle &&
            msg.role === "user" &&
            !chat.messages.some((m) => m.role === "user")
          ) {
            chat.title = msg.text.slice(0, 25);
          }

          // Prefer saved MongoDB title
          if (msg.chatTitle && msg.chatTitle.trim()) {
            chat.title = msg.chatTitle;
            chat.hasSavedTitle = true;
          }

          chat.messages.push({
            role: msg.role,
            text: msg.text,
          });
        });

        const loadedChats = Array.from(
          groupedChats.values()
        );

        setChats(loadedChats);

        if (loadedChats.length > 0) {
          const latestChat =
            loadedChats[loadedChats.length - 1];

          setActiveChat(latestChat.id);
        }

        setToken(currentUser.token);

        console.log(
          "Chat history loaded:",
          loadedChats.length
        );

      } catch (error) {
        console.error("Chat history error:", error);

        setHistoryError(
          "Could not load chat history. Check Spring Boot and refresh the page."
        );
      }
    };

    loadChatHistory();
  }, []);

  // Test backend connection
  const testBackend = async () => {
    try {
      setBackendStatus("Connecting...");

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/test`
      );

      if (!response.ok) {
        throw new Error("Backend request failed");
      }

      const data = await response.text();

      setBackendStatus(data);

    } catch (error) {
      console.error("Backend connection error:", error);

      setBackendStatus(
        "Connection failed. Check Spring Boot."
      );
    }
  };

  // Send message to AI
  const sendMessage = async () => {
    if (!message.trim() || busy || !token) return;

    let chatId = activeChat;

    const currentMessage = message.trim();

    setOpenMenu(null);
    setActionError("");
    closeMobileSidebar();

    if (!chatId) {
      chatId = crypto.randomUUID();
      setActiveChat(chatId);
    }

    const userMessage = {
      role: "user",
      text: currentMessage,
    };

    setChats((prev) => {
      const exists = prev.find(
        (chat) => chat.id === chatId
      );

      if (exists) {
        return prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  userMessage,
                ],
              }
            : chat
        );
      }

      return [
        ...prev,
        {
          id: chatId,
          title: currentMessage.slice(0, 25),
          messages: [userMessage],
        },
      ];
    });

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: currentMessage,
            chatId: String(chatId),
          }),
        }
      );

      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          `Backend error: ${response.status}`
        );
      }

      const data = await response.json();

      const aiMessage = {
        role: "assistant",
        text: data.reply,
      };

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                title: data.chatTitle || chat.title,
                messages: [
                  ...chat.messages,
                  aiMessage,
                ],
              }
            : chat
        )
      );

    } catch (error) {
      console.error("AI Chat Error:", error);

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    text: "Sorry, I couldn't complete your request. Please check Spring Boot and Ollama, then try again.",
                  },
                ],
              }
            : chat
        )
      );

    } finally {
      setLoading(false);
    }
  };

  // Open rename dialog
  const openRenameDialog = (chat) => {
    if (busy || !token) return;

    setRenameChatId(chat.id);
    setNewTitle(chat.title);
    setOpenMenu(null);
    setActionError("");
  };

  // Close rename dialog
  const closeRenameDialog = () => {
    if (actionLoading) return;

    setRenameChatId(null);
    setNewTitle("");
    setActionError("");
  };

  // Rename chat using backend API
  const renameChat = async () => {
    if (
      !renameChatId ||
      !newTitle.trim() ||
      newTitle.trim().length > 100 ||
      actionLoading ||
      loading ||
      !token
    ) {
      return;
    }

    setActionLoading(true);
    setActionError("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/chat/${encodeURIComponent(renameChatId)}/rename`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: newTitle.trim(),
          }),
        }
      );

      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          `Rename failed: ${response.status}`
        );
      }

      const data = await response.json();

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === renameChatId
            ? {
                ...chat,
                title: data.chatTitle,
              }
            : chat
        )
      );

      setRenameChatId(null);
      setNewTitle("");

    } catch (error) {
      console.error("Rename chat error:", error);

      setActionError(
        "Could not rename chat. Please try again."
      );

    } finally {
      setActionLoading(false);
    }
  };

  // Open delete confirmation dialog
  const openDeleteDialog = (chatId) => {
    if (busy || !token) return;

    setDeleteChatId(chatId);
    setOpenMenu(null);
    setActionError("");
  };

  // Close delete dialog
  const closeDeleteDialog = () => {
    if (actionLoading) return;

    setDeleteChatId(null);
    setActionError("");
  };

  // Delete chat using backend API
  const deleteChat = async () => {
    if (
      !deleteChatId ||
      actionLoading ||
      loading ||
      !token
    ) {
      return;
    }

    setActionLoading(true);
    setActionError("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/chat/${encodeURIComponent(deleteChatId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          `Delete failed: ${response.status}`
        );
      }

      // Remove deleted chat from sidebar
      setChats((prev) =>
        prev.filter(
          (chat) => chat.id !== deleteChatId
        )
      );

      // Reset active chat if it was deleted
      if (activeChat === deleteChatId) {
        setActiveChat(null);
        setMessage("");
      }

      setDeleteChatId(null);

    } catch (error) {
      console.error("Delete chat error:", error);

      setActionError(
        "Could not delete chat. Please try again."
      );

    } finally {
      setActionLoading(false);
    }
  };

  // Get current chat
  const currentChat = chats.find(
    (chat) => chat.id === activeChat
  );

  // Get chat selected for deletion
  const chatToDelete = chats.find(
    (chat) => chat.id === deleteChatId
  );

  // Automatically scroll when messages change
  useEffect(() => {
    const container = messagesRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
          ? "auto"
          : "smooth",
      });
    }
  }, [
    activeChat,
    currentChat?.messages.length,
    loading,
  ]);

  // Create new chat
  const newChat = () => {
    if (busy || !token) return;

    setActiveChat(null);
    setMessage("");
    setOpenMenu(null);
    setCopiedMessage(null);

    closeMobileSidebar();
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-950 text-white">

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}

      {/* Sidebar */}
      {sidebarOpen && (
        <aside className="fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] shrink-0 bg-gray-900 p-4 flex flex-col border-r border-gray-800 md:relative md:z-auto md:w-64">

          {/* Sidebar heading */}
          <div className="flex items-center justify-between mb-8">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold">
                AI
              </div>

              <div>
                <h1 className="text-lg font-bold">
                  AI Chatbot
                </h1>

                <p className="text-xs text-gray-400">
                  Personal AI Assistant
                </p>
              </div>

            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="md:hidden text-xl text-gray-400 hover:text-white p-2"
            >
              ×
            </button>

          </div>

          {/* New Chat Button */}
          <button
            onClick={newChat}
            disabled={!token || busy}
            className="w-full p-3 rounded-xl border border-gray-700 hover:bg-gray-800 text-left disabled:opacity-50 transition"
          >
            + New Chat
          </button>

          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mt-8 mb-3">
            Chat History
          </h2>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2">

            {chats.length === 0 && token && (
              <p className="text-sm text-gray-500 p-2">
                No conversations yet.
              </p>
            )}

            {chats.map((chat) => (
              <div key={chat.id}>

                <div
                  className={`flex items-center rounded-xl transition ${
                    activeChat === chat.id
                      ? "bg-gray-700"
                      : "hover:bg-gray-800"
                  }`}
                >

                  {/* Chat title */}
                  <button
                    onClick={() => {
                      setActiveChat(chat.id);
                      setOpenMenu(null);
                      setCopiedMessage(null);
                      closeMobileSidebar();
                    }}
                    disabled={busy}
                    title={chat.title}
                    className="flex-1 min-w-0 text-left p-3 truncate text-sm disabled:opacity-50"
                  >
                    {chat.title}
                  </button>

                  {/* Three-dot menu */}
                  <button
                    onClick={() =>
                      setOpenMenu(
                        openMenu === chat.id
                          ? null
                          : chat.id
                      )
                    }
                    disabled={busy || !token}
                    title="Chat options"
                    aria-label={`Options for ${chat.title}`}
                    aria-expanded={openMenu === chat.id}
                    className="px-3 py-2 mr-1 rounded-md hover:bg-gray-600 text-xl disabled:opacity-50"
                  >
                    ⋯
                  </button>

                </div>

                {/* Dropdown menu */}
                {openMenu === chat.id && (
                  <div className="ml-auto mt-1 w-36 bg-gray-800 border border-gray-700 rounded-xl shadow-lg p-1">

                    <button
                      onClick={() =>
                        openRenameDialog(chat)
                      }
                      disabled={busy}
                      className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-gray-700"
                    >
                      Rename
                    </button>

                    <button
                      onClick={() =>
                        openDeleteDialog(chat.id)
                      }
                      disabled={busy}
                      className="w-full text-left px-3 py-2 text-sm text-red-400 rounded-md hover:bg-gray-700"
                    >
                      Delete
                    </button>

                  </div>
                )}

              </div>
            ))}

          </div>

          {/* Logged-in user */}
          <div className="border-t border-gray-700 pt-4">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 shrink-0 rounded-full bg-blue-600 flex items-center justify-center font-semibold">
                {userName.charAt(0).toUpperCase() || "U"}
              </div>

              <div className="min-w-0">

                <p className="text-xs text-gray-400">
                  Logged in as
                </p>

                <p className="font-semibold truncate">
                  {userName}
                </p>

              </div>

            </div>

          </div>

        </aside>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">

        {/* Header */}
        <header className="h-16 shrink-0 border-b border-gray-800 flex items-center px-3 sm:px-5 gap-3">

          <button
            onClick={() =>
              setSidebarOpen(!sidebarOpen)
            }
            aria-label="Toggle chat sidebar"
            aria-expanded={sidebarOpen}
            className="text-xl rounded-lg p-2 hover:bg-gray-800 transition"
          >
            ☰
          </button>

          <div className="min-w-0">

            <h2 className="font-semibold truncate">
              {currentChat?.title || "My AI Assistant"}
            </h2>

            <p className="text-xs text-gray-400">
              Powered by Ollama
            </p>

          </div>

          <button
            onClick={logout}
            className="ml-auto shrink-0 border border-gray-700 hover:bg-gray-800 px-3 py-2 rounded-lg text-sm font-semibold transition"
          >
            Logout
          </button>

        </header>

        {/* Backend Connection Test */}
        <div className="shrink-0 px-3 sm:px-5 py-2 border-b border-gray-800 flex flex-wrap items-center gap-2">

          <button
            onClick={testBackend}
            className="border border-gray-700 hover:bg-gray-800 px-3 py-1.5 rounded-lg text-xs font-semibold"
          >
            Test Backend Connection
          </button>

          <p className="text-xs text-gray-400">
            Backend Status:{" "}

            <span
              className={
                backendStatus.startsWith("Connection failed")
                  ? "text-red-400"
                  : backendStatus === "Not tested" ||
                    backendStatus === "Connecting..."
                  ? "text-gray-400"
                  : "text-green-400"
              }
            >
              {backendStatus}
            </span>

          </p>

        </div>

        {/* Messages */}
        <section
          ref={messagesRef}
          className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6"
        >

          {historyError ? (
            <div className="h-full flex items-center justify-center text-red-400 text-center">
              {historyError}
            </div>

          ) : !token ? (
            <div className="h-full flex items-center justify-center text-gray-400">
              Verifying your session...
            </div>

          ) : !currentChat ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">

              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-2xl font-bold mb-6 shadow-lg">
                AI
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold mb-3">
                Hello, {userName}! 👋
              </h1>

              <p className="text-gray-400 mb-8">
                How can I help you today?
              </p>

              {/* Suggested prompts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl">

                {[
                  "Explain Java programming",
                  "Write a Python program",
                  "Help me prepare for an interview",
                  "Explain Spring Boot",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => setMessage(prompt)}
                    disabled={busy || !token}
                    className="text-left text-sm border border-gray-800 rounded-xl p-4 hover:bg-gray-800 hover:border-gray-600 transition disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}

              </div>

            </div>

          ) : (
            <div className="max-w-3xl mx-auto space-y-6 pb-4">

              {currentChat.messages.map((msg, index) => (
                <div
                  key={`${activeChat}-${index}`}
                  className={`flex ${
                    msg.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >

                  {/* AI Avatar */}
                  {msg.role === "assistant" && (
                    <div className="hidden sm:flex w-8 h-8 shrink-0 bg-blue-600 rounded-lg items-center justify-center text-xs font-bold mr-3 mt-1">
                      AI
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div
                    className={`max-w-[95%] sm:max-w-[85%] min-w-0 break-words p-3 sm:p-4 rounded-2xl ${
                      msg.role === "user"
                        ? "bg-blue-600 whitespace-pre-wrap"
                        : "bg-gray-800 border border-gray-700/50"
                    }`}
                  >

                    {msg.role === "assistant" ? (
                      <>

                        {/* Formatted AI response */}
                        <MarkdownMessage
                          content={msg.text}
                        />

                        {/* Copy entire response */}
                        <div className="mt-3 border-t border-gray-700 pt-2">

                          <button
                            type="button"
                            aria-live="polite"
                            onClick={() =>
                              copyResponse(
                                msg.text,
                                `${activeChat}-${index}`
                              )
                            }
                            className={`rounded-md px-2 py-1 text-xs hover:bg-gray-700 transition ${
                              copiedMessage?.key ===
                                `${activeChat}-${index}` &&
                              copiedMessage.label === "Copied!"
                                ? "text-green-400"
                                : "text-gray-300"
                            }`}
                          >

                            {copiedMessage?.key ===
                            `${activeChat}-${index}`
                              ? copiedMessage.label
                              : "Copy response"}

                          </button>

                        </div>

                      </>

                    ) : (
                      msg.text
                    )}

                  </div>

                </div>
              ))}

              {/* AI Loading Animation */}
              {loading && (
                <div className="flex justify-start">

                  <div className="hidden sm:flex w-8 h-8 shrink-0 bg-blue-600 rounded-lg items-center justify-center text-xs font-bold mr-3 mt-1">
                    AI
                  </div>

                  <div className="bg-gray-800 text-gray-300 p-4 rounded-2xl">

                    <span
                      role="status"
                      className="flex items-center gap-3"
                    >

                      <span
                        aria-hidden="true"
                        className="flex gap-1"
                      >

                        {[0, 1, 2].map((dot) => (
                          <span
                            key={dot}
                            className="h-2 w-2 rounded-full bg-blue-400 motion-safe:animate-bounce"
                            style={{
                              animationDelay: `${dot * 150}ms`,
                            }}
                          />
                        ))}

                      </span>

                      <span className="text-sm">
                        AI is thinking...
                      </span>

                    </span>

                  </div>

                </div>
              )}

            </div>
          )}

        </section>

        {/* Message Input */}
        <div className="shrink-0 p-3 sm:p-5 border-t border-gray-800 bg-gray-950">

          <div className="max-w-3xl mx-auto flex items-end gap-2 rounded-2xl border border-gray-700 bg-gray-900 p-2 focus-within:border-blue-500 transition">

            <textarea
              rows={2}
              aria-label="Message"
              value={message}
              onChange={(e) =>
                setMessage(e.target.value)
              }
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message your AI assistant..."
              disabled={busy || !token}
              className="flex-1 min-w-0 resize-none bg-transparent rounded-xl px-3 py-2 outline-none disabled:opacity-50"
            />

            <button
              onClick={sendMessage}
              disabled={
                busy ||
                !message.trim() ||
                !token
              }
              className="shrink-0 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-400 px-4 sm:px-6 py-3 rounded-xl font-semibold transition"
            >
              {loading ? "Wait..." : "Send"}
            </button>

          </div>

          <p className="hidden sm:block text-center text-xs text-gray-500 mt-3">
            Enter to send · Shift + Enter for a new line
          </p>

          <p className="text-center text-xs text-gray-500 mt-2">
            AI can make mistakes. Verify important information.
          </p>

        </div>

      </main>

      {/* Rename Chat Dialog */}
      {renameChatId !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-heading"
            className="w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl p-6 shadow-xl"
          >

            <h2
              id="rename-heading"
              className="text-xl font-semibold mb-4"
            >
              Rename Chat
            </h2>

            <input
              type="text"
              value={newTitle}
              onChange={(e) =>
                setNewTitle(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  renameChat();
                }

                if (e.key === "Escape") {
                  closeRenameDialog();
                }
              }}
              maxLength={100}
              autoFocus
              disabled={actionLoading}
              placeholder="Enter new chat title"
              aria-label="New chat title"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
            />

            <p className="text-xs text-gray-400 text-right mt-2">
              {newTitle.length}/100
            </p>

            {actionError && (
              <p className="text-red-400 text-sm mt-3">
                {actionError}
              </p>
            )}

            <div className="flex justify-end gap-3 mt-6">

              <button
                onClick={closeRenameDialog}
                disabled={actionLoading}
                className="px-4 py-2 border border-gray-600 rounded-lg hover:bg-gray-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={renameChat}
                disabled={
                  actionLoading ||
                  !newTitle.trim() ||
                  newTitle.trim().length > 100
                }
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
              >
                {actionLoading ? "Saving..." : "Save"}
              </button>

            </div>

          </div>

        </div>
      )}

      {/* Delete Chat Confirmation Dialog */}
      {deleteChatId !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-heading"
            className="w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl p-6 shadow-xl"
          >

            <h2
              id="delete-heading"
              className="text-xl font-semibold mb-4"
            >
              Delete Chat?
            </h2>

            <p className="text-gray-300">
              Are you sure you want to delete{" "}

              <span className="font-semibold text-white">
                "{chatToDelete?.title}"
              </span>

              ?
            </p>

            <p className="text-sm text-gray-400 mt-3">
              This conversation will be permanently deleted.
              This action cannot be undone.
            </p>

            {actionError && (
              <p className="text-red-400 text-sm mt-3">
                {actionError}
              </p>
            )}

            <div className="flex justify-end gap-3 mt-6">

              <button
                onClick={closeDeleteDialog}
                disabled={actionLoading}
                className="px-4 py-2 border border-gray-600 rounded-lg hover:bg-gray-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={deleteChat}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {actionLoading ? "Deleting..." : "Delete"}
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}