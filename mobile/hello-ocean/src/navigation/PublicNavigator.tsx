import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import ForgotPasswordScreen from "../screens/public/ForgotPasswordScreen";
import HomeScreen from "../screens/public/HomeScreen";
import LoginScreen from "../screens/public/LoginScreen";
import RegisterScreen from "../screens/public/RegisterScreen";
import SearchScreen from "../screens/public/SearchScreen";
import ServiceCatalogScreen from "../screens/public/ServiceCatalogScreen";
import ServiceRegistrationScreen from "../screens/public/ServiceRegistrationScreen";
import type { PublicStackParamList } from "./types";

const Stack =
    createNativeStackNavigator<PublicStackParamList>();

export default function PublicNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
                headerShown: false,
                animation: "slide_from_right",
                contentStyle: {
                    backgroundColor: "#FFFFFF",
                },
            }}
        >
            <Stack.Screen
                name="Home"
                component={HomeScreen}
            />

            <Stack.Screen
                name="Login"
                component={LoginScreen}
            />

            <Stack.Screen
                name="Register"
                component={RegisterScreen}
            />

            <Stack.Screen
                name="ForgotPassword"
                component={ForgotPasswordScreen}
            />

            <Stack.Screen
                name="Search"
                component={SearchScreen}
            />

            <Stack.Screen
                name="ServiceCatalog"
                component={ServiceCatalogScreen}
            />

            <Stack.Screen
                name="ServiceRegistration"
                component={ServiceRegistrationScreen}
            />
        </Stack.Navigator>
    );
}
