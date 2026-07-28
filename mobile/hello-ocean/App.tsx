import {
    NavigationContainer,
} from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import {
    SafeAreaProvider,
} from "react-native-safe-area-context";
import "./global.css";

import PublicNavigator from "./src/navigation/PublicNavigator";

export default function App() {
    return (
        <SafeAreaProvider>
            <NavigationContainer>
                <StatusBar style="dark" />

                <PublicNavigator />
            </NavigationContainer>
        </SafeAreaProvider>
    );
}
