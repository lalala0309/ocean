import { ScrollView, View } from "react-native";
import Markdown from "react-native-markdown-display";

interface Props {
    content: string;
    onLinkPress: (url: string) => void;
}

export default function MarkdownContent({ content, onLinkPress }: Props) {
    if (!content.trim()) return null;

    return (
        <Markdown
            onLinkPress={(url) => {
                onLinkPress(url);
                return false;
            }}
            rules={{
                table: (node, children) => (
                    <ScrollView key={node.key} horizontal nestedScrollEnabled>
                        <View style={{ minWidth: 320, borderWidth: 1, borderColor: "#CBD9E6", borderRadius: 6 }}>
                            {children}
                        </View>
                    </ScrollView>
                ),
            }}
            style={{
                body: { fontSize: 14, lineHeight: 23, color: "#35445B" },
                paragraph: { marginTop: 0, marginBottom: 10 },
                heading1: { fontSize: 22, fontWeight: "700", color: "#2F416D" },
                heading2: { fontSize: 18, fontWeight: "700", color: "#2F416D" },
                heading3: { fontSize: 15, fontWeight: "600", color: "#2F416D", marginTop: 12, marginBottom: 6 },
                heading4: { fontSize: 14, fontWeight: "600", color: "#2F416D" },
                strong: { fontWeight: "700", color: "#2F416D" },
                link: { color: "#587C8D", textDecorationLine: "underline" },
                list_item: { marginBottom: 4 },
                blockquote: { backgroundColor: "#F5EFEB", borderColor: "#587C8D", borderLeftWidth: 3, padding: 10 },
                th: { backgroundColor: "#E8EFF4", padding: 8 },
                td: { padding: 8 },
                tr: { borderBottomWidth: 1, borderColor: "#CBD9E6" },
            }}
        >
            {content}
        </Markdown>
    );
}
