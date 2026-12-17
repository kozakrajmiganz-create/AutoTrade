import { userRepository } from "../Repositories/user-repositories.js";
export const userService = {
    async response() {
        console.log("eljut serv")
        const valami = userController.getUserById(1)
        return (valami)

    },
    async response(name) {
        const users = userRepository.getUsersByName(name);
        return { users };
    },
    async getAllUsers() {
        console.log("eljut serv")
        const users = await userRepository.getAllUsers();
        const userreturn = users.map(user => ({
            id: user.id,
            nev: user.nev
            // ide írd azokat a mezőket, amiket vissza szeretnél adni
        }));
        console.log("vissza serv");
        return userreturn;
    }
}