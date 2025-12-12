import { bcryptAdapter, JwtAdapter } from "../../config";
import { UserModel } from "../../data";
import { CustomError, LoginUserDto, RegisterUserDto, UserEntity } from "../../domain";


export class AuthService {


    constructor() { }

    public async registerUser( registerUserDto: RegisterUserDto) {
        const existUser = await UserModel.findOne({ email: registerUserDto.email });
        if( existUser ) throw CustomError.badRequest('Email already in use');

        try {
            const user = new UserModel(registerUserDto);

            user.password = bcryptAdapter.hash( registerUserDto.password );

            await user.save();
            const { password, ...userEntity } = UserEntity.fromObject(user); 

            return {
                user: {...userEntity},
                token: 'ABC'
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
}