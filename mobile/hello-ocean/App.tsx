import { LogBox } from "react-native";
LogBox.ignoreAllLogs(true);

import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import "./global.css";

import { AuthProvider } from "./src/contexts/AuthContext";
import { CallProvider } from "./src/contexts/CallContext";
import { ChatSocketProvider } from "./src/contexts/ChatSocketProvider";
import RootNavigator from "./src/navigation/RootNavigator";
// Ẩn thông báo lỗi và cảnh báo trên giao diện Expo Go
LogBox.ignoreAllLogs(true);
export default function App() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <NavigationContainer>
                    <ChatSocketProvider>
                        <CallProvider>
                            <StatusBar style="dark" />
                            <RootNavigator />
                        </CallProvider>
                    </ChatSocketProvider>
                </NavigationContainer>
            </AuthProvider>
        </SafeAreaProvider>
    );
}
