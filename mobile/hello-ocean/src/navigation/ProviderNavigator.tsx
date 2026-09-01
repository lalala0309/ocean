import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import ProviderHomeScreen from "../screens/provider/ProviderHomeScreen";
import type {
    ProviderStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<ProviderStackParamList>();

export default function ProviderNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="ProviderHome"
            screenOptions={{
                headerShown: false,
                contentStyle: {
                    backgroundColor:
                        "#F5EFEB",
                },
            }}
        >
            <Stack.Screen
                name="ProviderHome"
                component={
                    ProviderHomeScreen
                }
            />
        </Stack.Navigator>
    );
}
