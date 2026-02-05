/**
 * Supabase 데이터베이스 연동을 위한 파일
 * Supabase 클라이언트 설정 및 데이터베이스 CRUD 함수들을 관리합니다.
 */

// Supabase 설정
const SUPABASE_CONFIG = {
    url: 'https://qyohjgymqvjkesyrxfzb.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5b2hqZ3ltcXZqa2VzeXJ4ZnpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyNzc2NTIsImV4cCI6MjA4NTg1MzY1Mn0.kTsIneYCLC0xy1W6_G-df919zl1pGhWUzUCaT4bedYk'
};

// Supabase 클라이언트 초기화
// window.supabase는 CDN에서 로드된 전역 supabase 객체입니다
const { createClient } = window.supabase;
const supabaseClient = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);

/**
 * 모든 평가한 영화 목록을 가져오는 함수
 * @returns {Promise<Array>} 영화 목록 배열
 */
async function getAllMyMovies() {
    try {
        const { data, error } = await supabaseClient
            .from('my_movies')
            .select('*')
            .order('saved_at', { ascending: false });

        if (error) {
            throw error;
        }

        return data || [];

    } catch (error) {
        console.error('영화 목록 조회 중 에러:', error);
        throw error;
    }
}

/**
 * 특정 영화의 내 평점을 가져오는 함수
 * @param {number} movieId - TMDB 영화 ID
 * @returns {Promise<Object|null>} 영화 정보 객체 또는 null
 */
async function getMyMovieByMovieId(movieId) {
    try {
        // maybeSingle()은 결과가 0개면 null, 1개면 데이터를 반환합니다
        const { data, error } = await supabaseClient
            .from('my_movies')
            .select('*')
            .eq('movie_id', movieId)
            .maybeSingle();

        if (error) {
            console.error('영화 조회 중 에러:', error);
            throw error;
        }

        return data; // 데이터가 없으면 자동으로 null 반환

    } catch (error) {
        console.error('영화 조회 중 에러:', error);
        return null;
    }
}

/**
 * 영화 평점을 저장하는 함수 (새로 추가 또는 업데이트)
 * @param {Object} movieData - 저장할 영화 정보
 * @returns {Promise<Object>} { data: 저장된 영화 데이터, isUpdate: 업데이트 여부 }
 */
async function saveMyMovie(movieData) {
    try {
        // 먼저 해당 영화가 이미 있는지 확인
        const existingMovie = await getMyMovieByMovieId(movieData.movie_id);

        if (existingMovie) {
            // 이미 있으면 업데이트
            const { data, error } = await supabaseClient
                .from('my_movies')
                .update({
                    title: movieData.title,
                    poster_path: movieData.poster_path,
                    vote_average: movieData.vote_average,
                    release_date: movieData.release_date,
                    my_rating: movieData.my_rating,
                    saved_at: new Date().toISOString()
                })
                .eq('movie_id', movieData.movie_id)
                .select()
                .maybeSingle();

            if (error) {
                throw error;
            }

            return { data, isUpdate: true };

        } else {
            // 없으면 새로 추가
            const { data, error } = await supabaseClient
                .from('my_movies')
                .insert([{
                    movie_id: movieData.movie_id,
                    title: movieData.title,
                    poster_path: movieData.poster_path,
                    vote_average: movieData.vote_average,
                    release_date: movieData.release_date,
                    my_rating: movieData.my_rating
                }])
                .select()
                .maybeSingle();

            if (error) {
                throw error;
            }

            return { data, isUpdate: false };
        }

    } catch (error) {
        console.error('영화 저장 중 에러:', error);
        throw error;
    }
}

/**
 * 영화를 삭제하는 함수
 * @param {number} movieId - TMDB 영화 ID
 * @returns {Promise<boolean>} 성공 여부
 */
async function deleteMyMovie(movieId) {
    try {
        const { error } = await supabaseClient
            .from('my_movies')
            .delete()
            .eq('movie_id', movieId);

        if (error) {
            throw error;
        }

        return true;

    } catch (error) {
        console.error('영화 삭제 중 에러:', error);
        throw error;
    }
}

/**
 * LocalStorage의 데이터를 Supabase로 마이그레이션하는 함수
 * 기존에 LocalStorage에 저장된 데이터가 있다면 Supabase로 옮깁니다.
 * @returns {Promise<void>}
 */
async function migrateLocalStorageToSupabase() {
    try {
        // LocalStorage에서 기존 데이터 가져오기
        const localData = localStorage.getItem('myMovies');
        
        if (!localData) {
            console.log('마이그레이션할 LocalStorage 데이터가 없습니다.');
            return;
        }

        const movies = JSON.parse(localData);
        
        if (!Array.isArray(movies) || movies.length === 0) {
            console.log('마이그레이션할 영화가 없습니다.');
            return;
        }

        console.log(`${movies.length}개의 영화를 Supabase로 마이그레이션 중...`);

        // 각 영화를 Supabase에 저장
        for (const movie of movies) {
            try {
                await saveMyMovie({
                    movie_id: movie.id,
                    title: movie.title,
                    poster_path: movie.poster_path,
                    vote_average: movie.vote_average,
                    release_date: movie.release_date,
                    my_rating: movie.myRating
                });
            } catch (error) {
                console.error(`영화 "${movie.title}" 마이그레이션 실패:`, error);
            }
        }

        // 마이그레이션 완료 후 LocalStorage 데이터 백업 후 삭제
        localStorage.setItem('myMovies_backup', localData);
        localStorage.removeItem('myMovies');

        console.log('마이그레이션이 완료되었습니다!');
        alert('기존 데이터가 Supabase 데이터베이스로 성공적으로 이동되었습니다!');

    } catch (error) {
        console.error('마이그레이션 중 에러 발생:', error);
        alert('데이터 마이그레이션 중 일부 오류가 발생했습니다. 콘솔을 확인해주세요.');
    }
}
