import {
    Info, BookOpen, FileText, ClipboardList,
    ShieldCheck, Wallet, MessageCircleMore,
} from "lucide-react-native";

export const NAVY = "#2F416D";
export const TEAL = "#587C8D";

const icons: Record<string, typeof FileText> = {
    about: Info,
    guide: BookOpen,
    terms: FileText,
    regulations: ClipboardList,
    privacy: ShieldCheck,
    "cancellation-refund": Wallet,
    faq: MessageCircleMore,
};

export function getDocumentIcon(slug: string) {
    return icons[slug] ?? FileText;
}

export interface HelpSection {
    id: string;
    title: string;
    content: string;
}

export function parseHelpDocument(content: string) {
    const intro: string[] = [];
    const sections: HelpSection[] = [];
    let current: HelpSection | undefined;
    let fence: string | undefined;

    for (const line of content.replace(/\r\n/g, "\n").split("\n")) {
        const marker = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
        if (marker) {
            if (!fence) {
                fence = marker[1];
            } else if (marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
                fence = undefined;
            }
        }

        const heading = !fence && !marker
            ? line.match(/^##\s+(.+?)\s+\{#([\w-]+)\}\s*$/)
            : null;

        if (heading) {
            current = { id: heading[2], title: heading[1], content: "" };
            sections.push(current);
        } else if (current) {
            current.content += `${line}\n`;
        } else {
            intro.push(line);
        }
    }

    return { introduction: intro.join("\n").trim(), sections };
}

export function parseHelpLink(url: string, currentSlug: string) {
    if (url.startsWith("#")) {
        return { slug: currentSlug, sectionId: url.slice(1) };
    }
    if (url === "/help" || url === "/help/") {
        return { slug: "about", sectionId: undefined };
    }
    const match = url.match(/^\/help\/([\w-]+)(?:#([\w-]+))?$/);
    return match ? { slug: match[1], sectionId: match[2] } : null;
}
