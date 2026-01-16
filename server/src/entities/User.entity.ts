import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, OneToOne, JoinColumn } from "typeorm";
import { Conversation } from "./Conversation.entity";
// Aşağıdaki iki dosyayı birazdan oluşturacağız, şimdilik hata verirse korkma
import { UserPerformance } from "./UserPerformance.entity";
import { UserVocabulary } from "./UserVocabulary.entity";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    name!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password!: string;

    @Column({ default: false })
    has2FA!: boolean;

    // 2FA Email Verification
    @Column({ nullable: true })
    twoFactorCode!: string;

    @Column({ nullable: true })
    twoFactorCodeExpires!: Date;

    // Email Verification (for signup)
    @Column({ default: false })
    emailVerified!: boolean;

    @Column({ nullable: true })
    emailVerificationCode!: string;

    @Column({ nullable: true })
    emailVerificationCodeExpires!: Date;

    @Column({ nullable: true })
    passwordResetToken!: string;

    @Column({ nullable: true })
    passwordResetTokenExpires!: Date;

    @Column({ default: "en" })
    preferredLanguage!: string;

    @Column({ default: 0 })
    currentStreak!: number;

    @Column({ default: 0 })
    longestStreak!: number;

    @Column({ default: 0 })
    totalXP!: number;

    @Column({ nullable: true })
    lastLoginDate!: Date;

    // --- YENİ EKLENENLER (SQL'de eklediğimiz kolonlar) ---
    @Column({ default: "A1" })
    currentLevel!: string;

    @Column({ default: "General" })
    learningPurpose!: string;

    @Column({ nullable: true })
    phone!: string;

    @Column({ nullable: true })
    location!: string;

    @Column({ nullable: true, type: "text" })
    bio!: string;

    @Column({ nullable: true, type: "longtext" })
    avatarUrl!: string; // Profile photo URL
    // -----------------------------------------------------

    @Column({ default: true })
    isActive!: boolean;

    @Column({ default: false })
    isGuest!: boolean;

    @OneToMany(() => Conversation, conversation => conversation.user)
    conversations!: Conversation[];

    // --- YENİ BAĞLANTILAR (Dashboard ve Kelimeler için) ---
    
    // Bir kullanıcının bir performans raporu olur
    @OneToOne(() => UserPerformance, performance => performance.user)
    performance!: UserPerformance;

    // Bir kullanıcının birden çok kelimesi olur
    @OneToMany(() => UserVocabulary, vocabulary => vocabulary.user)
    vocabulary!: UserVocabulary[];
    
    // ------------------------------------------------------

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}