import { bcryptAdapter, envs, JwtAdapter } from "../../config";
import { UserModel } from "../../data";
import { CustomError, LoginUserDto, RegisterUserDto, UserEntity } from "../../domain";
import { EmailService } from "./email.service";


export class AuthService {


    constructor(
        private readonly emailService: EmailService
    ) { }

    public async registerUser( registerUserDto: RegisterUserDto) {
        const existUser = await UserModel.findOne({ email: registerUserDto.email });
        if( existUser ) throw CustomError.badRequest('Email already in use');

        try {
            const user = new UserModel(registerUserDto);

            user.password = bcryptAdapter.hash( registerUserDto.password );

            await user.save();

            this.sendEmailValidationLink( user.email );

            const { password, ...userEntity } = UserEntity.fromObject(user); 
            const token = await JwtAdapter.generateToken({ id: user.id });
            if( !token ) throw CustomError.internalServerError('Token generation failed');

            return {
                user: {...userEntity},
                token: token
            }
        } catch (error) {
            throw CustomError.internalServerError(`${ error }`);
        }
    }


    public async loginUser( loginUserDto: LoginUserDto ) {
        
        const existUser = await UserModel.findOne({ email: loginUserDto.email });

        if( !existUser ) throw CustomError.notFound('User not found');
        
        const isMatch = bcryptAdapter.compare( loginUserDto.password, existUser.password );
        if( !isMatch ) throw CustomError.unauthorized('Invalid credentials');

        const { password, ...userEntity } = UserEntity.fromObject(existUser);

        const token = await JwtAdapter.generateToken({ id: userEntity.id });
        if( !token ) throw CustomError.internalServerError('Token generation failed');

        return {
            user: userEntity,
            token: token
        };
    }

    private sendEmailValidationLink = async ( toEmail: string ) => {

        const token = await JwtAdapter.generateToken({ toEmail });
        if( !token ) throw CustomError.internalServerError('Token generation failed');

        const link = `${ envs.WEB_SERVICE_URL }auth/validate-email/${ token }`;

        const htmlBody = `
            <h1>Please click the link below to validate your email address</h1>
            <a href="${ link }">Validate Your Email: ${ toEmail }</a>
        `;

        const options = {
            to: toEmail,
            subject: 'Email Validation',
            htmlBody: htmlBody
        }

        const isSent = await this.emailService.sendEmail( options );
        if( !isSent ) throw CustomError.internalServerError('Error sending validation email');

        return true;

    }

    public validateEmail = async ( token: string ) => {

        const payload = await JwtAdapter.verifyToken( token );
        if( !payload ) throw CustomError.unauthorized('Invalid or expired token');

        const { toEmail } = payload as { toEmail: string};
        if( !toEmail ) throw CustomError.internalServerError('Email not found in token');

        const user = await UserModel.findOne({ email: toEmail });
        if( !user ) throw CustomError.notFound('User not found');

        user.emailValidated = true;
        await user.save();

        return true;

    }




}