/**
 * 메인 애플리케이션 로직을 담당하는 파일
 * UI 업데이트, 이벤트 처리, Supabase 데이터베이스 관리 등을 담당합니다.
 */

// DOM 요소들을 변수에 저장
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const searchResults = document.getElementById('searchResults');
const resultsTitle = document.getElementById('resultsTitle');
const movieModal = document.getElementById('movieModal');
const movieDetails = document.getElementById('movieDetails');
const closeModal = document.querySelector('.close');
const myMovies = document.getElementById('myMovies');

// 현재 선택된 영화 정보를 저장하는 변수
let currentMovie = null;

// 현재 선택된 별점을 저장하는 변수
let selectedRating = 0;

/**
 * 페이지 로드 시 실행되는 초기화 함수
 */
async function init() {
    // 이벤트 리스너 등록
    searchBtn.addEventListener('click', handleSearch);
    
    // 엔터키로 검색 가능하도록 설정
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });

    // 모달 닫기 이벤트
    closeModal.addEventListener('click', closeMovieModal);
    
    // 모달 외부 클릭 시 닫기
    window.addEventListener('click', (e) => {
        if (e.target === movieModal) {
            closeMovieModal();
        }
    });

    // LocalStorage 데이터를 Supabase로 마이그레이션 (한 번만 실행)
    await migrateLocalStorageToSupabase();

    // 저장된 영화 목록 로드
    await loadMyMovies();
}

/**
 * 검색 버튼 클릭 시 실행되는 함수
 */
async function handleSearch() {
    const query = searchInput.value.trim();
    
    // 검색어가 비어있는 경우
    if (!query) {
        alert('검색어를 입력해주세요.');
        return;
    }

    try {
        // 로딩 표시
        searchResults.innerHTML = '<div class="loading">영화 검색 중</div>';
        resultsTitle.style.display = 'block';

        // API를 통해 영화 검색
        const data = await searchMovies(query);

        // 검색 결과 표시
        displaySearchResults(data.results);

    } catch (error) {
        // 에러 발생 시 에러 메시지 표시
        searchResults.innerHTML = `
            <div class="error-message">
                영화 검색 중 오류가 발생했습니다: ${error.message}
            </div>
        `;
    }
}

/**
 * 검색 결과를 화면에 표시하는 함수
 * @param {Array} movies - 영화 목록 배열
 */
function displaySearchResults(movies) {
    // 검색 결과가 없는 경우
    if (!movies || movies.length === 0) {
        searchResults.innerHTML = '<p class="empty-message">검색 결과가 없습니다.</p>';
        return;
    }

    // 영화 카드 HTML 생성
    const moviesHtml = movies.map(movie => `
        <div class="movie-card" onclick="showMovieDetails(${movie.id})">
            <img 
                src="${getPosterUrl(movie.poster_path)}" 
                alt="${movie.title}"
                class="movie-poster"
            >
            <div class="movie-info">
                <h3 class="movie-title">${movie.title}</h3>
                <div class="movie-rating">
                    <span>⭐</span>
                    <span>${formatRating(movie.vote_average)}</span>
                </div>
                <div class="movie-year">${getYear(movie.release_date)}</div>
            </div>
        </div>
    `).join('');

    searchResults.innerHTML = moviesHtml;
}

/**
 * 영화 상세 정보 모달을 표시하는 함수
 * @param {number} movieId - 영화 ID
 */
async function showMovieDetails(movieId) {
    try {
        // 로딩 표시
        movieDetails.innerHTML = '<div class="loading">영화 정보 로딩 중</div>';
        movieModal.style.display = 'block';

        // API를 통해 영화 상세 정보 가져오기
        const movie = await getMovieDetails(movieId);
        currentMovie = movie;

        // 상세 정보 HTML 생성
        const detailsHtml = `
            <div class="movie-detail">
                <div class="detail-header">
                    <img 
                        src="${getPosterUrl(movie.poster_path)}" 
                        alt="${movie.title}"
                        class="detail-poster"
                    >
                    <div class="detail-info">
                        <h2 class="detail-title">${movie.title}</h2>
                        <p style="color: #999; font-style: italic; margin-bottom: 15px;">
                            ${movie.original_title}
                        </p>
                        <div class="detail-meta">
                            <div class="meta-item">
                                <span>⭐</span>
                                <strong>${formatRating(movie.vote_average)}</strong>
                                <span>(${movie.vote_count.toLocaleString()} votes)</span>
                            </div>
                            <div class="meta-item">
                                <span>📅</span>
                                <span>${movie.release_date || '미정'}</span>
                            </div>
                            <div class="meta-item">
                                <span>⏱️</span>
                                <span>${movie.runtime ? movie.runtime + '분' : '정보 없음'}</span>
                            </div>
                        </div>
                        ${movie.genres && movie.genres.length > 0 ? `
                            <div style="margin-top: 10px;">
                                ${movie.genres.map(g => `
                                    <span style="display: inline-block; background: #667eea; color: white; 
                                          padding: 5px 15px; border-radius: 15px; margin-right: 5px; 
                                          margin-bottom: 5px; font-size: 0.9rem;">
                                        ${g.name}
                                    </span>
                                `).join('')}
                            </div>
                        ` : ''}
                        ${movie.tagline ? `
                            <p style="margin-top: 15px; font-style: italic; color: #667eea;">
                                "${movie.tagline}"
                            </p>
                        ` : ''}
                    </div>
                </div>
                
                <div class="detail-overview">
                    <h3 style="color: #667eea; margin-bottom: 10px;">줄거리</h3>
                    <p>${movie.overview || '줄거리 정보가 없습니다.'}</p>
                </div>

                <!-- 별점 입력 영역 -->
                <div class="rating-section">
                    <h3>이 영화를 평가해주세요</h3>
                    <div class="star-rating" id="starRating">
                        ${[1, 2, 3, 4, 5].map(num => `
                            <span class="star" data-rating="${num}" onclick="selectRating(${num})">
                                ★
                            </span>
                        `).join('')}
                    </div>
                    <button class="save-rating-btn" onclick="saveMyRating()">
                        내 평점 저장
                    </button>
                </div>
            </div>
        `;

        movieDetails.innerHTML = detailsHtml;

        // 이미 평가한 영화인 경우 별점 표시
        const savedRating = await getMyRating(movieId);
        if (savedRating) {
            selectRating(savedRating);
        }

    } catch (error) {
        movieDetails.innerHTML = `
            <div class="error-message">
                영화 정보를 불러오는 중 오류가 발생했습니다: ${error.message}
            </div>
        `;
    }
}

/**
 * 별점을 선택하는 함수
 * @param {number} rating - 선택한 별점 (1-5)
 */
function selectRating(rating) {
    selectedRating = rating;
    const stars = document.querySelectorAll('.star');
    
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

/**
 * 내 평점을 저장하는 함수 (Supabase 버전)
 */
async function saveMyRating() {
    // 별점이 선택되지 않은 경우
    if (selectedRating === 0) {
        alert('별점을 선택해주세요.');
        return;
    }

    // 현재 영화 정보가 없는 경우
    if (!currentMovie) {
        alert('영화 정보를 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
        return;
    }

    try {
        // 영화 정보 객체 생성
        const movieData = {
            movie_id: currentMovie.id,
            title: currentMovie.title,
            poster_path: currentMovie.poster_path,
            vote_average: currentMovie.vote_average,
            release_date: currentMovie.release_date,
            my_rating: selectedRating
        };

        // Supabase에 저장 (isUpdate로 업데이트 여부 확인)
        const result = await saveMyMovie(movieData);
        
        if (result.isUpdate) {
            alert('평점이 수정되었습니다!');
        } else {
            alert('평점이 저장되었습니다!');
        }

        // 내 영화 목록 다시 로드
        await loadMyMovies();

        // 모달 닫기
        closeMovieModal();

    } catch (error) {
        alert('평점 저장 중 오류가 발생했습니다: ' + error.message);
        console.error('평점 저장 에러:', error);
    }
}

/**
 * 저장된 영화의 내 평점을 가져오는 함수 (Supabase 버전)
 * @param {number} movieId - 영화 ID
 * @returns {Promise<number>} 저장된 평점 (없으면 0)
 */
async function getMyRating(movieId) {
    try {
        const movie = await getMyMovieByMovieId(movieId);
        return movie ? movie.my_rating : 0;
    } catch (error) {
        console.error('평점 조회 에러:', error);
        return 0;
    }
}

/**
 * 내가 평가한 영화 목록을 로드하는 함수 (Supabase 버전)
 */
async function loadMyMovies() {
    try {
        // 로딩 표시
        myMovies.innerHTML = '<div class="loading">영화 목록 불러오는 중</div>';

        // Supabase에서 영화 목록 가져오기
        const myMoviesList = await getAllMyMovies();

        // 저장된 영화가 없는 경우
        if (!myMoviesList || myMoviesList.length === 0) {
            myMovies.innerHTML = '<p class="empty-message">아직 평가한 영화가 없습니다.</p>';
            return;
        }

        // 영화 카드 HTML 생성
        const moviesHtml = myMoviesList.map(movie => `
            <div class="movie-card my-movie-card" onclick="showMovieDetails(${movie.movie_id})">
                <img 
                    src="${getPosterUrl(movie.poster_path)}" 
                    alt="${movie.title}"
                    class="movie-poster"
                >
                <div class="my-rating">⭐ ${movie.my_rating}</div>
                <div class="movie-info">
                    <h3 class="movie-title">${movie.title}</h3>
                    <div class="movie-rating">
                        <span>⭐</span>
                        <span>${formatRating(movie.vote_average)}</span>
                    </div>
                    <div class="movie-year">${getYear(movie.release_date)}</div>
                </div>
                <button class="delete-btn" onclick="deleteMyMovieFromDB(event, ${movie.movie_id})">
                    삭제
                </button>
            </div>
        `).join('');

        myMovies.innerHTML = moviesHtml;

    } catch (error) {
        myMovies.innerHTML = `
            <div class="error-message">
                영화 목록을 불러오는 중 오류가 발생했습니다: ${error.message}
            </div>
        `;
        console.error('영화 목록 로드 에러:', error);
    }
}

/**
 * 내가 평가한 영화를 삭제하는 함수 (Supabase 버전)
 * @param {Event} event - 클릭 이벤트
 * @param {number} movieId - 삭제할 영화 ID
 */
async function deleteMyMovieFromDB(event, movieId) {
    // 이벤트 버블링 방지 (카드 클릭 이벤트가 발생하지 않도록)
    event.stopPropagation();

    if (confirm('이 영화를 삭제하시겠습니까?')) {
        try {
            // Supabase에서 영화 삭제
            await deleteMyMovie(movieId);
            
            alert('영화가 삭제되었습니다.');
            
            // 목록 다시 로드
            await loadMyMovies();

        } catch (error) {
            alert('영화 삭제 중 오류가 발생했습니다: ' + error.message);
            console.error('영화 삭제 에러:', error);
        }
    }
}

/**
 * 모달을 닫는 함수
 */
function closeMovieModal() {
    movieModal.style.display = 'none';
    currentMovie = null;
    selectedRating = 0;
}

// 페이지 로드 완료 시 초기화 실행
document.addEventListener('DOMContentLoaded', init);
