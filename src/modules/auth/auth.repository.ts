import { pool } from "../../config/db";
import type { SignupRepositoryPayload } from "./auth.interface";



const signupUser = async (payload : SignupRepositoryPayload) => {
    const {name,email, passwordHash,role} = payload

    const result = await pool.query(`INSERT INTO users (name,email, password, role) 
                            VALUES ($1,$2,$3,$4) RETURNING id, name, email,role, created_at, updated_at;  `,[name, email, passwordHash, role],
                        );
return result
}


const loginUser = async(email : string) => {

    const user = await pool.query(`SELECT * FROM users WHERE email=$1`,[email])


   return user
}



export const authRepository = {
  signupUser,
  loginUser,
};