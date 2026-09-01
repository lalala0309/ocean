import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import StaffHomeScreen from "../screens/staff/StaffHomeScreen";
import type {
    StaffStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<StaffStackParamList>();

export default function StaffNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="StaffHome"
            screenOptions={{
                headerShown: false,
                contentStyle: {
                    backgroundColor:
                        "#F5EFEB",
                },
            }}
        >
            <Stack.Screen
                name="StaffHome"
                component={StaffHomeScreen}
            />
        </Stack.Navigator>
    );
}
