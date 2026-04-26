"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NotifItem = { type: string; message: string; href: string };

export default function NotificationBell() {
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<{ count: number; items: NotifItem[] }>({
    count: 0,
    items: [],
  });

  useEffect(() => {
    setMounted(true);
    fetch("/api/notifications")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});

    const interval = setInterval(() => {
      fetch("/api/notifications")
        .then((r) => r.json())
        .then(setData)
        .catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  if (!mounted) {
    return (
      <button className="relative p-2 rounded-full hover:bg-gray-100 transition-colors">
        <Bell size={18} className="text-gray-600" />
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="relative p-2 rounded-full hover:bg-gray-100 transition-colors">
        <Bell size={18} className="text-gray-600" />
        {data.count > 0 && (
          <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {data.count > 9 ? "9+" : data.count}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {data.items.length === 0 ? (
          <div className="px-3 py-4 text-sm text-gray-500 text-center">All clear!</div>
        ) : (
          data.items.map((item, i) => (
            <DropdownMenuItem key={i} className={`flex items-start gap-2 px-3 py-2 cursor-pointer ${
                  item.type.includes("overdue") ? "text-red-600" : "text-orange-600"
                }`}>
              <Link href={item.href} className="flex items-start gap-2 w-full">
                <Bell size={14} className="mt-0.5 shrink-0" />
                <span className="text-sm">{item.message}</span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
