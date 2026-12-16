"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CHAT_MAX_USER_CHARS } from "@/lib/chat-public";
import { SITE_NAME } from "@/lib/site";

function viewingSlug(pathname: string): string {
  const match = pathname.match(/^\/cars\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
  return match?.[1] ?? "";
}

function messageText(message: UIMessage): string {
  return message.parts
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export function ChatWidget() {
  const pathname = usePathname() || "/";
  const slug = viewingSlug(pathname);
  const transport = useRef(new DefaultChatTransport({ api: "/api/chat" })).current;
  const { messages, sendMessage, status, stop, error, clearError } = useChat({ transport });
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [covered, setCovered] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("intro-lock")
  );
  const launchRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  const busy = status === "submitted" || status === "streaming";
  const last = messages[messages.length - 1];
  const waiting =
    busy && (!last || last.role !== "assistant" || messageText(last).length === 0);
  const inquiry = slug ? `/inquiry?car=${encodeURIComponent(slug)}` : "/inquiry";

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setCovered(root.classList.contains("intro-lock"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) {
      if (opened.current) launchRef.current?.focus();
      return;
    }
    opened.current = true;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTop = log.scrollHeight;
  }, [messages, busy, open]);

  if (covered) return null;

  function ask(text: string) {
    const trimmed = text.trim().slice(0, CHAT_MAX_USER_CHARS);
    if (!trimmed || busy) return;
    if (error) clearError();
    setInput("");
    void sendMessage({ text: trimmed }, { body: { viewingSlug: slug } });
  }

  const suggestions = slug
    ? ["這台車的售價與里程？", "這台車有哪些配備？"]
    : ["目前有哪些車？", "預算 300 萬以內有什麼？"];

  return (
    <div className="chat-dock">
      {open ? (
        <section
          className="chat-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="inventory-chat-title"
          id="inventory-chat"
        >
          <header className="chat-head">
            <div>
              <p className="engraved">{SITE_NAME}</p>
              <h2 id="inventory-chat-title">庫存諮詢</h2>
            </div>
            <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="關閉">
              關閉
            </button>
          </header>

          <div className="chat-log" ref={logRef}>
            {messages.length === 0 ? (
              <>
                <p className="chat-empty">
                  可以問已刊登車輛的年份、里程、售價與配備。看車、試乘或議價，請聯絡顧問。
                </p>
                <div className="chat-suggestions">
                  {suggestions.map((prompt) => (
                    <button key={prompt} type="button" onClick={() => ask(prompt)} disabled={busy}>
                      {prompt}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              messages.map((message) => {
                const text = messageText(message);
                if (!text || (message.role !== "user" && message.role !== "assistant")) return null;
                return (
                  <p key={message.id} className={`chat-bubble ${message.role}`}>
                    {text}
                  </p>
                );
              })
            )}
            {waiting ? <p className="chat-pending">查詢刊登資料…</p> : null}
          </div>

          <p className="chat-sr" aria-live="polite">
            {busy ? "正在查詢刊登資料" : error ? "目前無法回答，請改聯絡顧問" : ""}
          </p>

          {error ? (
            <p className="chat-notice" role="status">
              目前無法回答。請稍後再試，或由顧問 LINE 協助。網站其他功能不受影響。
            </p>
          ) : null}

          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              ask(input);
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              maxLength={CHAT_MAX_USER_CHARS}
              rows={2}
              placeholder={slug ? "想問這台車什麼？" : "想了解哪一台？"}
              aria-label="詢問已刊登車輛"
              enterKeyHint="send"
              autoComplete="off"
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  ask(input);
                }
              }}
            />
            {busy ? (
              <button type="button" className="chat-send" onClick={() => stop()}>
                停止
              </button>
            ) : (
              <button type="submit" className="chat-send" disabled={!input.trim()}>
                送出
              </button>
            )}
          </form>

          <footer className="chat-foot">
            <span>僅依官網已刊登資料回答。</span>
            <Link href={inquiry}>聯絡顧問</Link>
          </footer>
        </section>
      ) : null}

      <button
        ref={launchRef}
        type="button"
        className="chat-launch"
        hidden={open}
        aria-expanded={open}
        aria-controls="inventory-chat"
        onClick={() => setOpen(true)}
      >
        問車
      </button>
    </div>
  );
}
