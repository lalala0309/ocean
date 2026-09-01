import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import UserHomeScreen from "../screens/user/UserHomeScreen";
import type {
    UserStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<UserStackParamList>();

export default function UserNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="UserHome"
            screenOptions={{
                headerShown: false,
                contentStyle: {
                    backgroundColor:
                        "#FFFFFF",
                },
            }}
        >
            <Stack.Screen
                name="UserHome"
                component={UserHomeScreen}
            />
        </Stack.Navigator>
    );
}
