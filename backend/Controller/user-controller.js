import { userService } from "../Services/user-services.js";
export const userController = {
    async response(req, res) {
        console.log("eljut contr")
        const message = await userService.response();
        return res.json(message);
    },
    async response(req, res) {
        const name = req.body.name;
        const result = await userService.response(name);
        return res.json(result);
    },
    async users(req, res) {
        console.log("eljut contr")
        const result = await userService.getAllUsers();
        console.log("vissza contr")
        return res.json(result);
    }
}