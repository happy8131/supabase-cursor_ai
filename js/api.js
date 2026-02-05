/**
 * TMDB API 관련 함수들을 관리하는 파일
 * API 호출, 데이터 가져오기 등의 기능을 담당합니다.
 */

// TMDB API 설정
const API_CONFIG = {
    // TMDB API Bearer Token (인증키)
    ACCESS_TOKEN: 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJkYTUzZmRlMzc0NjVhMzcwNGY5OTMyNjg3N2EwODg1ZiIsIm5iZiI6MTYzODE2NzcwNS4xMDA5OTk4LCJzdWIiOiI2MWE0NzQ5OTAyMzFmMjAwOGQ3NTMyNmMiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.bD0BzGz05nnJt7qKDLP4Wj724l5hjzDYKquSsaJFn48',
    
    // API 베이스 URL
    BASE_URL: 'https://api.themoviedb.org/3',
    
    // 이미지 베이스 URL (포스터 이미지를 가져올 때 사용)
    IMAGE_BASE_URL: 'https://image.tmdb.org/t/p',
    
    // 포스터 크기 (w500 = 가로 500px)
    POSTER_SIZE: 'w500',
    
    // 기본 언어 설정
    LANGUAGE: 'ko-KR'
};

/**
 * API 요청을 보내는 기본 함수
 * @param {string} endpoint - API 엔드포인트 (예: '/search/movie')
 * @param {Object} params - 쿼리 파라미터 객체
 * @returns {Promise<Object>} API 응답 데이터
 */
async function fetchFromAPI(endpoint, params = {}) {
    try {
        // 쿼리 파라미터를 URL에 추가하기 위한 URLSearchParams 사용
        const queryParams = new URLSearchParams({
            language: API_CONFIG.LANGUAGE,
            ...params
        });

        // 전체 URL 생성
        const url = `${API_CONFIG.BASE_URL}${endpoint}?${queryParams}`;

        // fetch를 사용하여 API 호출
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${API_CONFIG.ACCESS_TOKEN}`,
                'accept': 'application/json'
            }
        });

        // 응답이 성공적이지 않은 경우 에러 처리
        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        // JSON 형태로 응답 데이터 반환
        const data = await response.json();
        return data;

    } catch (error) {
        console.error('API 호출 중 에러 발생:', error);
        throw error;
    }
}

/**
 * 영화를 검색하는 함수
 * @param {string} query - 검색할 영화 제목
 * @param {number} page - 페이지 번호 (기본값: 1)
 * @returns {Promise<Object>} 검색 결과 데이터
 */
async function searchMovies(query, page = 1) {
    try {
        // 검색어가 비어있는 경우 처리
        if (!query || query.trim() === '') {
            throw new Error('검색어를 입력해주세요.');
        }

        // search/movie 엔드포인트 호출
        const data = await fetchFromAPI('/search/movie', {
            query: query.trim(),
            page: page,
            include_adult: false // 성인 컨텐츠 제외
        });

        return data;

    } catch (error) {
        console.error('영화 검색 중 에러 발생:', error);
        throw error;
    }
}

/**
 * 특정 영화의 상세 정보를 가져오는 함수
 * @param {number} movieId - 영화 ID
 * @returns {Promise<Object>} 영화 상세 정보 데이터
 */
async function getMovieDetails(movieId) {
    try {
        // movie/{movie_id} 엔드포인트 호출
        const data = await fetchFromAPI(`/movie/${movieId}`);
        return data;

    } catch (error) {
        console.error('영화 상세 정보 조회 중 에러 발생:', error);
        throw error;
    }
}

/**
 * 포스터 이미지 URL을 생성하는 함수
 * @param {string} posterPath - 포스터 경로 (API에서 받은 poster_path)
 * @param {string} size - 이미지 크기 (기본값: w500)
 * @returns {string} 전체 이미지 URL
 */
function getPosterUrl(posterPath, size = API_CONFIG.POSTER_SIZE) {
    // posterPath가 없는 경우 SVG 기본 이미지 반환
    if (!posterPath) {
        // SVG로 만든 "No Image" 이미지 (base64 인코딩)
        return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9Ijc1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9Ijc1MCIgZmlsbD0iI2YwZjBmMCIvPgogIDx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj7wnY6sIOydtOuvuOyngCDsl4botLE8L3RleHQ+Cjwvc3ZnPg==';
    }
    
    // 전체 이미지 URL 생성
    return `${API_CONFIG.IMAGE_BASE_URL}/${size}${posterPath}`;
}

/**
 * 개봉일을 년도만 추출하는 함수
 * @param {string} releaseDate - 개봉일 (YYYY-MM-DD 형식)
 * @returns {string} 년도 (YYYY)
 */
function getYear(releaseDate) {
    if (!releaseDate) return '미정';
    return releaseDate.split('-')[0];
}

/**
 * 평점을 소수점 첫째자리까지 표시하는 함수
 * @param {number} rating - 평점
 * @returns {string} 포맷된 평점
 */
function formatRating(rating) {
    if (!rating) return '0.0';
    return rating.toFixed(1);
}
