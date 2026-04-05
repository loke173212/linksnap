import { add, sub, mul, div } from "./utils/math";
import { User } from "./types/user";
import { Router,Request,Response } from "express";
import router from "./routes/urls";
// Assignment 1 — math functions
console.log("--- Math Tests ---");
console.log(add(10, 5));
console.log(sub(10, 5));
console.log(mul(10, 5));
console.log(div(10, 5));
console.log(div(10, 0));

// Assignment 2 — User interface
console.log("\n--- User Tests ---");

const users: User[] = [
    {
        id: 1,
        name: "John",
        email: "john@example.com",
        createdAt: new Date(),
    },
    {
        id: 2,
        name: "Jane",
        email: "jane@example.com",
        createdAt: new Date(),
    },
];

console.log(users);

//assignment 3

let user : User[] = [];
let nextId:number = 1;

router.get("/",(req:Request,res:Response)=>{
    res.json(users);
});

router.post("/",(req:Request,res:Response)=>{
    const {user} = req.body;
});