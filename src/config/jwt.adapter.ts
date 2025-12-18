
import jwt from 'jsonwebtoken'
import { env } from 'process';

const  JWT_SECRET = env.JWT_SECRET || '';

export class JwtAdapter {

    static async generateToken( payload: any, duration: string = '2h' ) {
        return new Promise((resolve) => {
            jwt.sign( payload, JWT_SECRET, { expiresIn: 60* 60}, (err, token) => {
                if( err )  return resolve( null );
                resolve( token );
            });
        });
    }

    static verifyToken( token: string ) {
        return new Promise( ( resolve ) => {
            jwt.verify( token, JWT_SECRET, ( err, decoded ) => {
                if( err ) return resolve( null );
                resolve( decoded );
            });
        });
    }
}