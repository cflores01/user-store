import { Request, Response } from "express";
import { CustomError, LoginUserDto, RegisterUserDto } from "../../domain";
import { AuthService } from "../services/auth.service";



export class AuthController {

    constructor(
        public readonly authService: AuthService,
    ) {}

    private handleError = ( error: unknown, res: Response ) => {
        if( error instanceof CustomError){
            return res.status( error.statusCode ).json({ error: error.message });
        }

        console.log(`${ error }`);
        return res.status(500).json({ error: 'Internal Server Error' });
    }

    registerUser = async( req: Request, res: Response) => { 

        const [error, registerDto] = RegisterUserDto.create( req.body ); 
        if( error ) return res.status(400).json({ error });

        try{
            const user = await this.authService.registerUser( registerDto! )
            return res.json(user);
        }catch( err ){
            return this.handleError(err, res);
        }
    }

    loginUser = async( req: Request, res: Response) => { 

        const [error, loginDto] = LoginUserDto.create( req.body ); 
        if( error ) return res.status(400).json({ error });

        try{
            const user = await this.authService.loginUser( loginDto! )
            return res.json(user);
        }catch( err ){
            return this.handleError(err, res);
        }
    }

    validateEmail = async( req: Request, res: Response) => { 
        const { token } = req.params;
        try{
            await this.authService.validateEmail( token );
            res.json( 'Email validated successfully' );
        }catch( err ){
            return this.handleError(err, res)
        }
    }

}