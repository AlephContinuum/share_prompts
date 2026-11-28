"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { signIn, signOut, useSession, getProviders } from 'next-auth/react';

const Nav = () => {
    const { data:session } = useSession();
    const pathname = usePathname();

    const [providers, setProviders] = useState({});
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const closeMenu = () => setMenuOpen(false);

    // Close the mobile menu when the page changes
    useEffect(() => { setMenuOpen(false); }, [pathname]);

    // Close the mobile menu on a tap outside it or the Escape key
    useEffect(() => {
        if (!menuOpen) return;
        const onPointerDown = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
        };
        const onKeyDown = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [menuOpen]);

    useEffect(() => {
        const setUpProviders = async () => {
            const response = await getProviders();

            setProviders(response ?? {});
        }
        setUpProviders();

    }, [])

    return (
        <nav className='flex-between w-full mb-16 pt-3'>
            <Link href= "/" className='flex gap-2 flex-center'>
                <Image src="/assets/images/logo.svg" 
                       alt="PromptLab logo"
                       width={30} 
                       height={30}
                       />
                <p className="logo_text">PromptLab</p>
            </Link>


            {/* Desktop Navigation */}
            <div className='sm:flex hidden'>
                {session?.user ? (
                    <div className='flex gap-3 md:gap-5'>
                        <Link href="/playground" className='outline_btn'>
                            Playground
                        </Link>
                        <Link href="/create-prompt" className='black_btn'>
                            Create Post
                        </Link>
                        <button type='button' onClick={signOut} className='outline_btn'>
                            Sign Out
                        </button>

                        <Link href="/profile">
                            <Image 
                                src={session?.user.image}
                                width={37}
                                height={37}
                                className='rounded-full'
                                alt='profile'
                            />
                        </Link>
                    </div>
                ) : (
                    <>
                        {providers &&
                            Object.values(providers).map((provider) => (
                                <button type='button' key={provider.name} onClick={() => signIn(provider.id)} className='black_btn'>
                                    Sign In
                                </button>
                            ))}
                    </>
                )}
            </div>

            {/* Mobile Navigation: hamburger button + dropdown menu */}
            <div ref={menuRef} className='sm:hidden relative flex items-center gap-3'>
                {session?.user?.image && (
                    <Link href="/profile" aria-label='My profile'>
                        <Image
                            src={session.user.image}
                            width={32}
                            height={32}
                            className='rounded-full'
                            alt='profile'
                        />
                    </Link>
                )}

                <button
                    type='button'
                    onClick={() => setMenuOpen((open) => !open)}
                    className='flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white/80 text-gray-800'
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen}
                    aria-controls='mobile-menu'
                >
                    {menuOpen ? (
                        <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden='true'>
                            <path d='M6 6l12 12M18 6L6 18' />
                        </svg>
                    ) : (
                        <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden='true'>
                            <path d='M4 7h16M4 12h16M4 17h16' />
                        </svg>
                    )}
                </button>

                {menuOpen && (
                    <div id='mobile-menu' className='absolute right-0 top-full z-50 mt-3 flex w-56 flex-col gap-1 rounded-xl border border-gray-200 bg-white p-3 shadow-lg'>
                        {session?.user && (
                            <p className='mb-1 truncate border-b border-gray-100 px-3 pb-2 text-xs text-gray-500'>
                                Signed in as <span className='font-semibold text-gray-700'>{session.user.name}</span>
                            </p>
                        )}

                        <Link href='/playground' className='mobile_menu_link' onClick={closeMenu}>
                            Playground
                        </Link>

                        {session?.user ? (
                            <Link href='/create-prompt' className='mobile_menu_link' onClick={closeMenu}>
                                Create Post
                            </Link>
                        ) : (
                            <button
                                type='button'
                                className='mobile_menu_link text-left'
                                onClick={() => { closeMenu(); signIn('google', { callbackUrl: '/create-prompt' }); }}
                            >
                                Create Post
                            </button>
                        )}

                        {session?.user && (
                            <Link href='/profile' className='mobile_menu_link' onClick={closeMenu}>
                                My Profile
                            </Link>
                        )}

                        {session?.user ? (
                            <button
                                type='button'
                                onClick={() => { closeMenu(); signOut(); }}
                                className='mt-2 w-full black_btn'
                            >
                                Sign Out
                            </button>
                        ) : (
                            <button
                                type='button'
                                onClick={() => { closeMenu(); signIn('google'); }}
                                className='mt-2 w-full black_btn'
                            >
                                Sign in with Google
                            </button>
                        )}
                    </div>
                )}
            </div>
        </nav>
    )
}

export default Nav