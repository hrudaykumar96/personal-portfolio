"use client";

import { useEffect, useMemo, useState } from "react";

interface TypewriterRolesProps {
  prefix: string;
  roles: string[];
}

export function TypewriterRoles({ prefix, roles }: TypewriterRolesProps) {
  const safeRoles = useMemo(
    () => (roles.length > 0 ? roles : ["Full Stack Developer"]),
    [roles]
  );
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentWord = safeRoles[roleIndex % safeRoles.length];
    let timeout: ReturnType<typeof setTimeout>;

    if (!isDeleting && displayed.length < currentWord.length) {
      timeout = setTimeout(() => {
        setDisplayed(currentWord.slice(0, displayed.length + 1));
      }, 75);
    } else if (!isDeleting && displayed.length === currentWord.length) {
      timeout = setTimeout(() => {
        setIsDeleting(true);
      }, 1500);
    } else if (isDeleting && displayed.length > 0) {
      timeout = setTimeout(() => {
        setDisplayed(currentWord.slice(0, displayed.length - 1));
      }, 40);
    } else if (isDeleting && displayed.length === 0) {
      timeout = setTimeout(() => {
        setIsDeleting(false);
        setRoleIndex((prev) => (prev + 1) % safeRoles.length);
      }, 250);
    }

    return () => clearTimeout(timeout);
  }, [displayed, isDeleting, roleIndex, safeRoles]);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-lg font-semibold sm:text-2xl md:text-3xl lg:justify-start">
      <span className="text-slate-700 dark:text-slate-300">{prefix}</span>
      <span className="bg-gradient-to-r from-indigo-600 via-cyan-500 to-fuchsia-500 bg-clip-text text-transparent dark:from-cyan-400 dark:via-indigo-400 dark:to-fuchsia-400">
        {displayed}
      </span>
      <span
        aria-hidden="true"
        className="inline-block h-6 w-0.5 animate-pulse bg-indigo-600 sm:h-7 dark:bg-cyan-400"
      />
    </div>
  );
}
