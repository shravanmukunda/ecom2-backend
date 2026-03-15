"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsers = exports.createUser = void 0;
const user_service_1 = require("../services/user.service");
const createUser = async (req, res, next) => {
    try {
        const { name } = req.body;
        const user = await (0, user_service_1.createNewUser)(name);
        res.status(201).json({ user });
    }
    catch (error) {
        next(error);
    }
};
exports.createUser = createUser;
const getUsers = async (req, res, next) => {
    try {
        const { name } = req.query;
        const users = await (0, user_service_1.getNewUser)(name);
        res.status(200).json({ users });
    }
    catch (error) {
        next(error);
    }
};
exports.getUsers = getUsers;
//# sourceMappingURL=user.controller.js.map