"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";

const timeAgo = (date) => {
  if (!date) return "";
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  const units = [
    ["y", 31536000],
    ["mo", 2592000],
    ["d", 86400],
    ["h", 3600],
    ["m", 60],
  ];
  const [label, size] = units.find(([, size]) => s >= size);
  return `${Math.floor(s / size)}${label} ago`;
};

const PromptCard = ({ post, handleEdit, handleDelete, handleTagClick, onDeleted }) => {
  const { data: session } = useSession();
  const pathName = usePathname();
  const router = useRouter();
  const userId = session?.user?.id;
  const isAdmin = Boolean(session?.user?.isAdmin);
  const isOwner = Boolean(userId && userId === post.creator?._id);

  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  // "Show more" only appears when the prompt is actually longer than 6 lines
  const textRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return; // measure only while clamped
    const check = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check); // re-check when the card width changes
    observer.observe(el);
    return () => observer.disconnect();
  }, [post.prompt, expanded]);
  const [likes, setLikes] = useState(post.likes?.length ?? 0);
  const [liked, setLiked] = useState(Boolean(userId && post.likes?.includes(userId)));

  const creator = post.creator ?? { username: "deleted user", image: "/assets/images/logo.svg" };
  // Older prompts were saved with a leading "#" and without timestamps.
  const tag = (post.tag ?? "").replace(/^#+/, "");
  // A MongoDB ObjectId starts with its creation time (seconds, hex), so use that as a fallback.
  const createdAt = post.createdAt ?? new Date(parseInt(String(post._id).slice(0, 8), 16) * 1000);

  const handleProfileClick = () => {
    if (!post.creator) return;
    if (post.creator._id === userId) return router.push("/profile");
    router.push(`/profile/${post.creator._id}?name=${encodeURIComponent(post.creator.username)}`);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(post.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleAdminDelete = async () => {
    const name = post.creator?.username ?? "this user";
    if (!confirm(`Delete this prompt by ${name}? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/prompt/${post._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      onDeleted(post._id);
    } catch (err) {
      alert(err.message || "Could not delete the prompt");
      setDeleting(false);
    }
  };

  const handleLike = async () => {
    if (!userId) return alert("Sign in to like prompts");
    // Optimistic update, then reconcile with the server's answer
    setLiked(!liked);
    setLikes((n) => n + (liked ? -1 : 1));
    const res = await fetch(`/api/prompt/${post._id}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLiked(data.liked);
      setLikes(data.likes);
    } else {
      setLiked(liked);
      setLikes(post.likes?.length ?? 0);
    }
  };

  return (
    <div className='prompt_card'>
      <div className='flex justify-between items-start gap-5'>
        <div
          className='flex-1 min-w-0 flex justify-start items-center gap-3 cursor-pointer'
          onClick={handleProfileClick}
        >
          <Image
            src={creator.image || "/assets/images/logo.svg"}
            alt='user_image'
            width={40}
            height={40}
            className='shrink-0 rounded-full object-contain'
          />
          <div className='flex min-w-0 flex-col'>
            <h3 className='truncate font-satoshi font-semibold text-gray-900' title={creator.username}>{creator.username}</h3>
            <p className='font-inter text-xs text-gray-500'>{timeAgo(createdAt)}</p>
          </div>
        </div>

        <button type='button' className='copy_btn shrink-0' onClick={handleCopy} aria-label='Copy prompt'>
          <Image
            src={copied ? "/assets/icons/tick.svg" : "/assets/icons/copy.svg"}
            alt={copied ? "tick_icon" : "copy_icon"}
            width={12}
            height={12}
          />
        </button>
      </div>

      {/* Long prompts are cut to 6 lines so cards stay a similar size; "Show more" reveals the rest */}
      <p
        ref={textRef}
        className={`mt-4 font-satoshi text-sm text-gray-700 whitespace-pre-wrap break-words ${
          expanded ? "" : "line-clamp-6"
        }`}
      >
        {post.prompt}
      </p>
      {(overflowing || expanded) && (
        <button
          type='button'
          onClick={() => setExpanded((e) => !e)}
          className='mt-1 self-start text-xs font-semibold text-gray-500 hover:text-gray-800'
          aria-expanded={expanded}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
      <p
        className='mt-4 mb-4 font-inter text-sm blue_gradient cursor-pointer'
        onClick={() => handleTagClick && handleTagClick(tag)}
      >
        #{tag}
      </p>

      {/* mt-auto pushes the like / run / Try it bar to the bottom, so it lines up across a row */}
      <div className='mt-auto flex items-center justify-between border-t border-gray-100 pt-3 text-sm'>
        <button
          type='button'
          onClick={handleLike}
          className={`flex items-center gap-1 ${liked ? "text-rose-600" : "text-gray-500"}`}
          aria-pressed={liked}
        >
          {liked ? "♥" : "♡"} {likes}
        </button>
        {post.runCount > 0 && <span className='text-xs text-gray-400'>run {post.runCount}×</span>}
        <Link href={`/playground?id=${post._id}`} className='font-semibold text-gray-800 hover:underline'>
          Try it ▶
        </Link>
      </div>

      {isOwner && pathName === "/profile" && (
        <div className='mt-3 flex-center gap-4 border-t border-gray-100 pt-3'>
          <p className='font-inter text-sm green_gradient cursor-pointer' onClick={handleEdit}>
            Edit
          </p>
          <p className='font-inter text-sm orange_gradient cursor-pointer' onClick={handleDelete}>
            Delete
          </p>
        </div>
      )}

      {/* Admins can remove anyone else's prompt (moderation). The server re-checks admin status. */}
      {isAdmin && !isOwner && onDeleted && (
        <div className='mt-3 flex items-center justify-between border-t border-gray-100 pt-3'>
          <span className='rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500'>Admin</span>
          <button
            type='button'
            onClick={handleAdminDelete}
            disabled={deleting}
            className='text-sm font-semibold text-red-600 hover:underline disabled:opacity-50'
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      )}
    </div>
  );
};

export default PromptCard;
