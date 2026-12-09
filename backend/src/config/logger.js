import winston, { level } from 'winston';

 const logger = winston.createLogger({
    level:'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports:[
    new winston.transport.Console(),
    new winston.transport.File({filename:'error.log',level:'error'}),
    new winston.transport.File({filename: 'combined.log'}),
    ],
 });
 export default logger;