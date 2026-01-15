import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User.entity";

@Entity("notifications")
export class Notification {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { onDelete: "CASCADE" })
    @JoinColumn({ name: "userId" })
    user!: User;

    @Column()
    userId!: string;

    @Column({ type: "varchar", length: 50 })
    type!: "success" | "info" | "warning" | "error";

    @Column()
    title!: string;

    @Column({ type: "text" })
    message!: string;

    @Column({ default: false })
    read!: boolean;

    @CreateDateColumn()
    createdAt!: Date;
}

