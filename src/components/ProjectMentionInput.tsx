import { useEffect, useId, useRef, useState } from "react";

type User = { id: string; name: string };
const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

export function ProjectMentionInput({ users, className }: { users: User[]; className: string }) {
  const input = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  const [body, setBody] = useState("");
  const [cursor, setCursor] = useState(0);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [mentions, setMentions] = useState<User[]>([]);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => { setBody(""); setMentions([]); setOpen(false); };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);
  const match = /(?:^|\s)@([\p{L}\p{M}\p{N}_.-]*)$/u.exec(body.slice(0, cursor));
  const options = open && match ? users.filter(user => normalize(user.name).includes(normalize(match[1]))) : [];
  const visible = open && Boolean(match);

  function choose(user: User) {
    if (!match) return;
    const start = cursor - match[1].length - 1;
    const tail = body.slice(cursor).replace(/^[\p{L}\p{M}\p{N}_.-]+/u, "");
    const mention = `@${user.name} `;
    setBody(body.slice(0, start) + mention + tail);
    setMentions(current => [...current.filter(item => item.name !== user.name), user]);
    setOpen(false);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(start + mention.length, start + mention.length);
      setOpen(false);
    });
  }

  function track(position: number) {
    setCursor(position);
    setActive(0);
    setOpen(true);
  }

  return <div className="relative">
    <textarea ref={input} required name="body" rows={3} value={body}
      aria-label="Comentário" aria-autocomplete="list" aria-controls={visible ? listId : undefined}
      aria-activedescendant={visible && options[active] ? `${listId}-${active}` : undefined}
      placeholder="Escreva um comentário e use @ para mencionar alguém…"
      className={className} onBlur={() => setOpen(false)}
      onChange={event => { setBody(event.target.value); track(event.target.selectionStart); }}
      onClick={event => track(event.currentTarget.selectionStart)}
      onKeyUp={event => {
        if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) track(event.currentTarget.selectionStart);
      }}
      onKeyDown={event => {
        if (!visible) return;
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); }
        if (!options.length) return;
        if (event.key === "Enter" && options[active]) { event.preventDefault(); choose(options[active]); }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const next = (active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
          setActive(next);
          document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
        }
      }} />
    {mentions.filter(user => {
      const escaped = user.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?:^|\\s)@${escaped}(?=$|\\s|[,.!?;:])`, "u").test(body);
    }).map(user => <input key={user.id} type="hidden" name="mentions" value={user.id} />)}
    {visible && <ul id={listId} role="listbox" aria-label="Usuários para mencionar"
      className="absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-auto rounded-lg border border-[#d8e0ea] bg-white p-1 shadow-lg">
      {options.length ? options.map((user, index) => <li key={user.id} role="option" id={`${listId}-${index}`}
        aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => choose(user)}
        className={`cursor-pointer rounded-md px-3 py-2 text-xs text-[#042558] hover:bg-[#eef1f8] ${active === index ? "bg-[#eef1f8]" : ""}`}>@{user.name}</li>)
        : <li role="presentation" className="px-3 py-2 text-xs text-[#62738a]">Nenhum usuário encontrado</li>}
    </ul>}
  </div>;
}
