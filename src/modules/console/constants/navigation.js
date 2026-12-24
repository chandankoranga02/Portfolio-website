import {
  Bell,
  BookmarkCheck,
  CheckSquare,
  FileText,
  Film,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Link2,
  Lock,
  Mail,
  StickyNote,
  Users,
} from "lucide-react";

export const CONSOLE_NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/console",
        icon: LayoutDashboard,
        iconSrc: "/console-icons/dashboard.png",
        key: "overview",
      },
    ],
  },
  {
    label: "Vault & Lists",
    items: [
      {
        label: "Contacts",
        href: "/console/contacts",
        icon: Users,
        iconSrc: "/console-icons/contacts.png",
        key: "contacts",
      },
      {
        label: "Links",
        href: "/console/links",
        icon: Link2,
        iconSrc: "/console-icons/links.png",
        key: "links",
      },
      {
        label: "Documents",
        href: "/console/documents",
        icon: FileText,
        iconSrc: "/console-icons/documents.png",
        key: "documents",
      },
      {
        label: "Passwords",
        href: "/console/passwords",
        icon: Lock,
        iconSrc: "/console-icons/passwords.png",
        key: "passwords",
      },
      {
        label: "API Keys",
        href: "/console/api-keys",
        icon: KeyRound,
        iconSrc: "/console-icons/api-keys.png",
        key: "apiKeys",
      },
    ],
  },
  {
    label: "Workspace",
    items: [
      {
        label: "Notes",
        href: "/console/notes",
        icon: StickyNote,
        iconSrc: "/console-icons/notes.png",
        key: "notes",
      },
      {
        label: "Tasks",
        href: "/console/tasks",
        icon: CheckSquare,
        iconSrc: "/console-icons/tasks.png",
        key: "tasks",
      },
      {
        label: "Bucket List",
        href: "/console/bucket-list",
        icon: BookmarkCheck,
        iconSrc: "/console-icons/bucket-list.png",
        key: "bucketList",
      },
    ],
  },
  {
    label: "Media",
    items: [
      {
        label: "Photos",
        href: "/console/photos",
        icon: ImageIcon,
        iconSrc: "/console-icons/photos.png",
        key: "photos",
      },
      {
        label: "Videos",
        href: "/console/videos",
        icon: Film,
        iconSrc: "/console-icons/videos.png",
        key: "videos",
      },
    ],
  },
  {
    label: "Messaging",
    items: [
      {
        label: "Emails",
        href: "/console/emails",
        icon: Mail,
        iconSrc: "/console-icons/emails.png",
        lightBackdrop: true,
        key: "emails",
      },
      {
        label: "Notifications",
        href: "/console/email-notifications",
        icon: Bell,
        iconSrc: "/console-icons/notifications.png",
        key: "notifications",
      },
    ],
  },
];

export const ALL_CONSOLE_NAV_ITEMS = CONSOLE_NAV_GROUPS.flatMap((g) => g.items);

export function getActiveNavItem(pathname) {
  if (!pathname || pathname === "/console") return ALL_CONSOLE_NAV_ITEMS[0];
  return (
    ALL_CONSOLE_NAV_ITEMS.find(
      (item) => item.href !== "/console" && pathname.startsWith(item.href)
    ) || ALL_CONSOLE_NAV_ITEMS[0]
  );
}
