import app from "./app";
import { init } from "./config/db";
import { config } from "./config/env";



const main = async ( )=>{


   await init()

    app.listen(config.port, () => {
      console.log(`Example app listening on port ${config.port}`);
    });

}
main()