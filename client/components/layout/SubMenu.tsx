import React, { useEffect, useId, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useSidebarUi, type SidebarNavChild } from "./sidebarUi";

interface SubMenuProps {
  label: string;
  icon: React.ReactNode;
  children: SidebarNavChild[];
}

function useIsAnyChildActive(children: { to: string }[]) {
  const location = useLocation();
  return children.some(
    (child) =>
      location.pathname === child.to ||
      (child.to !== "/" && location.pathname.startsWith(`${child.to}/`)),
  );
}

export const SubMenu: React.FC<SubMenuProps> = ({ label, icon, children }) => {
  const { collapsed, flyout, openFlyout, closeFlyout } = useSidebarUi();
  const menuKey = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const initiallyOpen = useIsAnyChildActive(children);
  const [isOpen, setIsOpen] = useState(initiallyOpen);

  useEffect(() => {
    if (initiallyOpen) setIsOpen(true);
  }, [initiallyOpen]);

  const activeStyle =
    "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300";
  const baseStyle =
    "text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700";
  const isFlyoutOpen = flyout?.key === menuKey;

  if (collapsed) {
    return (
      <div className="relative flex justify-center">
        <button
          ref={triggerRef}
          type="button"
          title={label}
          aria-label={label}
          aria-expanded={isFlyoutOpen}
          aria-haspopup="menu"
          onClick={() => {
            const anchor = triggerRef.current?.getBoundingClientRect();
            if (!anchor) return;
            openFlyout({ key: menuKey, label, items: children, anchor });
          }}
          className={`flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-150 ${
            initiallyOpen || isFlyoutOpen ? activeStyle : baseStyle
          }`}
        >
          {icon}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => {
          closeFlyout();
          setIsOpen((open) => !open);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 font-medium transition-colors duration-150 ${
          initiallyOpen ? activeStyle : baseStyle
        }`}
      >
        <span className="flex items-center gap-2">
          {icon}
          {label}
        </span>
        <svg
          className={`h-4 w-4 transform transition-transform duration-150 ${
            isOpen ? "rotate-90" : "rotate-0"
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
      <div
        className={`overflow-hidden transition-all duration-150 ease-in-out ${
          isOpen ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="ml-3 space-y-1 border-l border-gray-300 py-1 pl-6 dark:border-gray-700">
          {children.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors duration-150 ${
                  isActive
                    ? "font-semibold text-blue-600 dark:text-blue-400"
                    : "text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                }`
              }
              end
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
};
